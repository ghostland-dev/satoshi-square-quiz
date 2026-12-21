describe("Home page", () => {
  const links = [
    ["Solo round", "/jouer"],
    ["Join a room", "/home"],
    ["Host a game", "/manager"],
    ["Lightning wallet", "/lightning"],
    ["Sign in", "/auth/signin"],
    ["Sign up", "/auth/signup"],
  ];

  links.forEach(([label, path]) => {
    it(`opens ${path} from "${label}"`, () => {
      cy.visit("/");
      cy.contains("a", label).click();
      cy.location("pathname").should("eq", path);
    });
  });
});
