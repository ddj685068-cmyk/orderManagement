/**************************************************
 * Common Handler to call Business Logic Functions
 **************************************************/
const SELECT = require('@sap/cds/lib/ql/SELECT');
const { validateOrderItem, calculateNetAmount, checkOrderConfirmable, confirmOrder } = require('./Utils/engine');
const cds = require('@sap/cds');


module.exports = class catalogService extends cds.ApplicationService {
    async init() {
        const { Products, orderItem, orders } = this.entities;

        //Before Handler To check all the validation part before creating an order Item
        this.before('CREATE', orderItem, async (req) => {
            await validateOrderItem(req, Products);
            console.log('before Handler');
        });

        // After Read  Handler to calculate Net amount of order Provided
        this.after('READ', orderItem, async (result) => {
            const items = Array.isArray(result) ? result : [result];
            for (let i = 0; i < items.length; i++) {
                items[i].netAmount = await calculateNetAmount(items[i], Products);
            }
        });


        //Before Handler To confirm order
        this.before('confirm', orders, async (req) => {
            const order = await checkOrderConfirmable(req, orders);
            req._order = order;
        });

        //On Handler To confirm order
        this.on('confirm', orders, async (req) => {
            return await confirmOrder(req._order, orders, orderItem, Products);

        })
        await super.init();
    }

}


