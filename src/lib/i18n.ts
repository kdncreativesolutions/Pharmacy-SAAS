import type { Lang } from "./types";

export const i18n = {
  en: {
    verifiedBadge: "UP FSDA Public Disclosure Portal",
    stockUpdated: "Stock Last Updated",
    timings: "Timings",
    callStore: "Call Pharmacy",
    licenceCardTitle: "Drug Licence & Store Details",
    form20: "Form 20 (Retail)",
    form21: "Form 21 (Schedule C/C1)",
    licenceHolder: "Licence Holder",
    premisesAddress: "Licensed Premises Address",
    pharmacistCardTitle: "Registered Pharmacist",
    pharmacistName: "Pharmacist Name",
    qualification: "Qualification",
    uppcReg: "UPPC Registration No.",
    stockDirTitle: "Medicine Stock Directory",
    stockDirSubRetail:
      "Live availability status updated weekly. Search by brand, salt, or company.",
    stockDirSubHospital:
      "Mandatory hospital pharmacy disclosure showing Manufacturer, PTR (Purchase Rate) & PTC (Patient Rate).",
    searchPlaceholder: "Search by brand name, generic salt, or manufacturer...",
    filterAll: "All",
    statusAvailable: "Available",
    statusLow: "Low Stock",
    statusOut: "Out of Stock",
    colBrand: "Brand & Generic Salt",
    colMfg: "Manufacturer",
    colPtr: "PTR (Purchase)",
    colPtc: "PTC (Patient)",
    colMrp: "MRP",
    colStatus: "Status",
    ptrLegend:
      "PTR = Price to Retailer (Hospital purchase rate) • PTC = Price to Consumer (Patient billing rate)",
    noResults: "No medicines match your search.",
    footerNotice:
      "Public Information Disclosure Portal — No Online Ordering, Payment, or Home Delivery of Medicines.",
    counterQrBtn: "Counter QR Poster",
    showingCount: "medicines",
  },
  hi: {
    verifiedBadge: "यूपी एफएसडीए जन सूचना पोर्टल",
    stockUpdated: "स्टॉक अंतिम अपडेट",
    timings: "समय",
    callStore: "कॉल करें",
    licenceCardTitle: "ड्रग लाइसेंस और मेडिकल स्टोर विवरण",
    form20: "फॉर्म 20 (रिटेल)",
    form21: "फॉर्म 21 (शेड्यूल C/C1)",
    licenceHolder: "लाइसेंस धारक",
    premisesAddress: "लाइसेंस प्राप्त पता",
    pharmacistCardTitle: "पंजीकृत फार्मासिस्ट",
    pharmacistName: "फार्मासिस्ट का नाम",
    qualification: "योग्यता",
    uppcReg: "यूपीपीसी पंजीकरण संख्या",
    stockDirTitle: "दवा स्टॉक सूची",
    stockDirSubRetail:
      "साप्ताहिक अपडेटेड उपलब्धता स्थिति। ब्रांड, सॉल्ट या कंपनी से खोजें।",
    stockDirSubHospital:
      "अस्पताल फार्मेसी के लिए अनिवार्य विवरण: निर्माता, PTR (खरीद दर) और PTC (मरीज दर)।",
    searchPlaceholder: "दवा का नाम, जेनेरिक सॉल्ट या कंपनी खोजें...",
    filterAll: "सभी",
    statusAvailable: "उपलब्ध",
    statusLow: "कम स्टॉक",
    statusOut: "स्टॉक समाप्त",
    colBrand: "ब्रांड और जेनेरिक सॉल्ट",
    colMfg: "निर्माता कंपनी",
    colPtr: "PTR (खरीद दर)",
    colPtc: "PTC (मरीज दर)",
    colMrp: "MRP",
    colStatus: "स्थिति",
    ptrLegend:
      "PTR = अस्पताल की खरीद दर • PTC = मरीज से ली जाने वाली बिलिंग दर",
    noResults: "आपकी खोज से कोई दवा नहीं मिली।",
    footerNotice:
      "जन सूचना प्रकटीकरण पोर्टल — इस वेबसाइट पर दवाओं की ऑनलाइन बिक्री या होम डिलीवरी नहीं होती है।",
    counterQrBtn: "काउंटर QR पोस्टर",
    showingCount: "दवाइयाँ",
  },
} as const;

export function getDict(lang: Lang) {
  return i18n[lang] || i18n.en;
}
