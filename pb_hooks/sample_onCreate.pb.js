/// <reference path="../pb_data/types.d.ts" />

onRecordCreate(async (e) => {
    // Check if the purchased product is the "free plan"

    var product_id = e.record.getString("product");
    let record = $app.findRecordById("productRecord", product_id)
    if (record.getBool("isFree") == true) {
        var user_id = e.record.getString("user");

        let expr1 = $dbx.hashExp({ "user": user_id });
        let expr2 = $dbx.hashExp({ "product": product_id });
        let existingRecords = $app.findAllRecords(
            "purchaseRecords",
            expr1, expr2
        )

        if (existingRecords.length >= 1) {
            throw new BadRequestError(`User already claimed 1 free plan purchase record.`);
        }
        else {
            // all good
        }
    }
    else {
        // paid plan. allow multiple purchaseRecords per user.
    }
    e.next();
}, "purchaseRecords");
