/*******************************************
 * Common Library to perform Business Logic
 *******************************************/



//Function to Validate Order Item
async function validateOrderItem(req, Product) {

    try {
        const { quantity, productId_productId  } = req.data;

        // Throw an error if quantity is not correct 
        if (!quantity || quantity <= 0) {
            return req.error(400, `Please Check Quantity before Order, Thanks.`);
        }

        //Check product in db Throw an error if not there in table 
        const product = await SELECT.one.from(Product).where({ productId: productId_productId });
        if (!product) {
            return req.error(400, `Product: ${productId_productId} Not Found, Please check Order.`);
        }

        //Check Stock In table
        if (product.stock < quantity) {
            return req.error(400, `Insufficient stock for ${product.name}`);
        }
    } catch (error) {
        req.error(500, `Internal Server Error.`);

    }
};


//Function to calculate total Amount of order 
async function calculateNetAmount(items, Products) {
    //Fetch Product from DB
    try {
        const productId  = items.productId_productId;
        const product = await SELECT.one.from(Products).where({ productId: productId });
        let price = 0;
        if (product) {
            price = product.price;
        }
        //Return Calculated Amount
        return items.quantity * price || 0;
    } catch (error) {
        throw new Error(`Failed to calculate net amount: ${error.message}`);


    }
};

//Check Order Confirmation
async function checkOrderConfirmable(req, orders) {
    try {
        const { orderId } = req.params[0];

        const order = await SELECT.one.from(orders).where({ orderId :orderId});

        // Not Found 
        if (!order) {
            req.error(404, `Order ${orderId} Not Found`);
            return null;
        }
        //Check Order Status if pen Throw Error
        if (order.status !== 'Open') {
            req.error(409, `Order ${orderId} Not in open status`);
            return null;
        }
        //return Order
        return order;
    } catch (error) {
        throw new Error(`Failed to Order Confirm: ${error.message}`);

    }
};


async function confirmOrder(order, orders, orderItem, product) {

    try {
        const items = await SELECT.from(orderItem).where({ orderId_orderId: order.orderId });
        const productIds = [];

        //Separate Out product Id
        for (let i = 0; i < items.length; i++) {
            productIds.push(items[i].productId_productId);
        }
        const products = await SELECT.from(product).where({ productId: productIds });

        const stock = {};
        //Separate Out Stock by product Id
        for (let i = 0; i < products.length; i++) {
            const p = products[i];
            stock[p.productId] = p.stock;

        }

        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            const currentStock = stock[item.productId_productId];//Current Stock
            const newStock = currentStock - item.quantity;//Calculate NEW Stocks
            //Update every Time New Stocks
            await UPDATE(product).set({ stock: newStock }).where({ productId: item.productId_productId  });
        }

        //Update Order Confirm
        await UPDATE(orders).set({ status: 'Confirmed' }).where({ orderId: order.orderId });
        return await SELECT.one.from(orders).where({ orderId: order.orderId });
    } catch (e) {
        throw new Error(`Failed to Confirm Order: ${e.message}`);

    }
}
module.exports = { validateOrderItem, calculateNetAmount, checkOrderConfirmable, confirmOrder };