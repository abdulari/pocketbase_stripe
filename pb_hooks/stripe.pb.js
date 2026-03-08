// const secret = $os.environ("STRIPE_WEBHOOK_SECRET");
// console.log(secret);

routerAdd("POST", "/webhook", (e) => {
    var data = e.requestInfo().body
    // $app.logger().info(data["type"])
    var check_this_data = false
    var process_this_data = false
    if (data["type"] == "invoice.payment_succeeded") {
        var session = data["data"]["object"]
        var customer_email = session["customer_email"]
        var products = session["lines"]["data"]
        for (var i = 0; i < products.length; i++) {
            var product = products[i]
            var description = product["description"]
            var period_start = product["period"]["start"]
            var period_end = product["period"]["end"]
        }
        $app.logger().info(`Product: ${description}, Period: ${new Date(period_start * 1000).toISOString()} - ${new Date(period_end * 1000).toISOString()}`)
        // var amount_total = session["amount_total"]
        // var currency = session["currency"]
        // Process the successful payment here
        $app.logger().info(`Payment succeeded for ${customer_email}`)
        check_this_data = true
        process_this_data = false
    }
    if (check_this_data == true) {
        let signature = e.requestInfo().headers["stripe_signature"] || '';
        const rawBody = readerToString(e.request.body)
        signature = signature.split(',').reduce((accum, x) => {
            const [k, v] = x.split('=');
            return { ...accum, [k]: v };
        }, {});
        $app.logger().info("Received data:", "json", signature);

        const secret = $os.getenv("STRIPE_WEBHOOK_SECRET");
        const hash = $security.hs256(`${signature.t}.${rawBody}`, secret);

        const isValid = $security.equal(hash, signature.v1);
        if (!isValid) {
            $app.logger().info("Invalid webhook signature.");
            throw new BadRequestError(`Invalid webhook signature.`);
        }
        check_this_data = true
        process_this_data = true
    }
    if (process_this_data == true) {
        $app.logger().info("data integrity verified. pushing info to PB");

        const user = $app.findRecordsByFilter(
            "users",
            `email="${customer_email}"`,
            "-created",
            1,
            0
        )
        const productRecord = $app.findRecordsByFilter(
            "productRecord",
            `isFree=false`,
            "-created",
            0,
            0
        )


        let matchedProduct = "";
        for (let i = 0; i < productRecord.length; i++) {
            var name = productRecord[i].getString("name");
            var id = productRecord[i].id;

            if (description.includes(name)) {
                matchedProduct = id;
            }
        }

        let purchaseRecordCollection = $app.findCollectionByNameOrId("purchaseRecords");
        $app.runInTransaction((txApp) => {
            let record = new Record(purchaseRecordCollection)
            record.set("user", user[0].id);
            record.set("product", matchedProduct);
            record.set("expiryDate", period_end);
            txApp.save(record);
        });
    }
    return { status: "ok" }
})
