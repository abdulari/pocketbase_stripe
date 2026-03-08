onBootstrap((e) => {
    if ($os.getenv("STRIPE_WEBHOOK_SECRET") == ""){
        throw new BadRequestError(`Environment STRIPE_WEBHOOK_SECRET is not set or empty`);
    }
    e.next()

    // e.app
})
