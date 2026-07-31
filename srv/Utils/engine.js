/*******************************************
 * Common Library to perform Business Logic
 *******************************************/



//Function to Validate Order Item
async function validateOrderItem(req, Product) {

    try {
        const { quantity, productId_productId } = req.data;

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
        const productId = items.productId_productId;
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

        const order = await SELECT.one.from(orders).where({ orderId: orderId });

        // Not Found 
        if (!order) {
            req.error(404, `Order ${orderId} Not Found`);
            return null;
        }
        //Check Order Status if confirmed Throw Error
        if (order.status === 'Confirmed') {
            req.error(409, `Order ${orderId} is allready Confirmed`);
            return null;
        }

        //Check Order Status if open Throw Error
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


        const demandList = []; // list of  productId, totalQuantity 

        for (let i = 0; i < items.length; i++) {
            const pid = items[i].productId_productId;
            const qty = items[i].quantity;

            let found = false;
            for (let j = 0; j < demandList.length; j++) {
                if (demandList[j].productId === pid) {
                    demandList[j].totalQuantity = demandList[j].totalQuantity + qty;
                    found = true;
                }
            }

            if (!found) {
                demandList.push({ productId: pid, totalQuantity: qty });
            }
        }

        for (let i = 0; i < demandList.length; i++) {
            productIds.push(demandList[i].productId);
        }

        const products = await SELECT.from(product).where({ productId: productIds });

        const stock = {};
        //Separate Out Stock by product Id
        for (let i = 0; i < demandList.length; i++) {
            const pid = demandList[i].productId;
            const totalQuantity = demandList[i].totalQuantity;

            let currentStock = 0;
            for (let j = 0; j < products.length; j++) {
                if (products[j].productId === pid) {
                    currentStock = products[j].stock;
                }
            }
            if (currentStock < totalQuantity) {
                throw `Insufficient Stock for product ${pid}`
            } 
            const newStock = currentStock - totalQuantity;
            await UPDATE(product).set({ stock: newStock }).where({ productId: pid });
        }

        //Update Order Confirm
        await UPDATE(orders).set({ status: 'Confirmed' }).where({ orderId: order.orderId });
        return await SELECT.one.from(orders).where({ orderId: order.orderId });
    } catch (e) {
        throw new Error(`Failed to Confirm Order: ${e.message}`);

    }
}

//Function to calculate Total Amount
async function calculateTotalAmount(order, orderItem, Products) {
    try {
        const items = await SELECT.from(orderItem).where({ orderId_orderId: order.orderId });
        let total = 0;
        for (let i = 0; i < items.length; i++) {
            const netAmount = await calculateNetAmount(items[i], Products);
            total = total + netAmount;
        }
        return total;
    } catch (e) {
        throw new Error(`Failed to calculate Total Amount: ${e.message}`);
    }
}

module.exports = { validateOrderItem, calculateNetAmount, checkOrderConfirmable, confirmOrder, calculateTotalAmount };