describe('Login Suite 1', () => {
    it('Login Test', () => {
        
        cy.visit('https://www.google.com/')
        cy.get('input#input.truncate').type('Virat Kohli {enter}');
      //  cy.get("input[type='search']").type('{enter}');
      //  cy.get('#password').type('admin123');
       // cy.get('#LoginBtn').click();
    });
})

    // cy.get('.wishlist.add-to-cart-btn', {timeout: 1000})
    // .first()
    // .click();})


//    1. candle 1 at both ends
//    2. candle 2 at one ends
//    3. when candle 1 is fully burns 
//    then light the other end of candle 2
//    Candle 2 had 30 min worth 

//    30 minute (candl2 1)
//    15 minute (candle 2)
//    total = 45 minutes

