// src/utils/index.js
export const createPageUrl = (pageName) => {
  // This turns "CreateInvoice" into "/create-invoice"
  return "/" + pageName.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
};
