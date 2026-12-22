describe("Join a room", () => {
  beforeEach(() => {
    cy.visit("/home");
  });

  it("asks for a room code", () => {
    cy.contains("label", "Room code").find("input").should("be.visible");
    cy.contains("button", "Join").should("be.visible");
  });

  it("goes back home", () => {
    cy.contains("a", "Back home").click();
    cy.url().should("eq", `${Cypress.config().baseUrl}/`);
  });
});
