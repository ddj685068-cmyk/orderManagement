using {orderManagement as db} from '../db/schema';

//Main Service To Expose Cap Entities
@requires: 'authenticated-user'
service catalogService {

    //Product Entity call (Read Only)
    
     @restrict: [
        { grant: 'READ', to: 'Viewer' },
        { grant: 'READ', to: 'Clerk' },
        { grant: 'READ', to: 'Manager' }
    ]
    @readonly
    entity Products   as projection on db.Products;

    //Order Entity CALL
     @restrict: [
        { grant: 'READ', to: ['Viewer','Clerk','Manager'] },
        { grant: ['CREATE','UPDATE','DELETE'], to: 'Clerk' },
        { grant: 'confirm', to: 'Manager' }
    ]
    entity orders    as projection on db.Orders
        actions {
            //  @requires: 'Manager'
            action confirm() returns orders;
        };

    //order Item entitY call
     @restrict: [
        { grant: 'READ', to: ['Viewer','Clerk','Manager'] },
        { grant: ['CREATE','UPDATE','DELETE'], to: 'Clerk' }
    ]
    entity orderItem as projection on db.OrderItems;

};
