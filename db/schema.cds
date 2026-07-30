//Project Namespace
namespace orderManagement;

// Entity For Product
entity Products {
    key productId : UUID;
        name      : String(100) not null;
        price     : Decimal(15, 2) not null;
        stock     : Integer not null default 0;
}

//Entity for Orders
entity Orders {
    key orderId             : UUID;
        customer            : String(100) not null;
        status              : String(20) default 'Open';
        items               : Composition of many OrderItems
                                  on items.orderId = $self;
        virtual totalAmount : Decimal(15, 2);
}

//Entity for Order Item
entity OrderItems {
    key orderItemId       : UUID;
        orderId           : Association to Orders not null;
        productId         : Association to Products not null;
        quantity          : Integer not null;
        virtual netAmount : Decimal(15, 2);

}
