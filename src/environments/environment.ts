export const environment = {
  // Local backend. Deploy frontend (PROD) replaces http://localhost:8080 with the repository variable BACKEND_URL.
  apiUrl: 'http://localhost:8080/api',
  keycloak: {
    url: 'https://keycloak.switchfully.com',
    realm: 'endproject-winx',
    clientId: 'lms-frontend',
  },
};
