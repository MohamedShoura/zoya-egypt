export const DEFAULT_SETTINGS = {
  contact: {
    phone1: "+20 12 2501 0777",
    phone2: "+20 12 1111 4664",
    whatsapp: "+20 103 322 7755",
    email: "res@zoyaeg.com",
    addressEn: "35 Obour Buildings, Salah Salem Avenue, Cairo 11811, Egypt",
    addressAr: "35 عمارات العبور، شارع صلاح سالم، القاهرة 11811، مصر",
    licence: "",
  },
  social: {
    facebook: "https://www.facebook.com/profile.php?id=61573035897644",
    instagram: "https://www.instagram.com/zoyaegypt_/",
    linkedin: "https://www.linkedin.com/company/zoya-egypt/",
  },
  home: {
    heroTitleEn: "Where will your story begin?",
    heroTitleAr: "من أين تبدأ حكايتك؟",
    heroTextEn: "Discover Egypt, explore the world and create a journey designed around you.",
    heroTextAr: "اكتشف مصر، واستكشف العالم، وصمّم رحلة على مقاسك.",
    closingTitleEn: "Your next journey starts here.",
    closingTitleAr: "رحلتك القادمة تبدأ من هنا.",
  },
  navigation: { showEgypt: true, showWorld: true, showJourneys: true, showExperiences: true, showServices: true, showBusiness: true, showStories: true, showAbout: true },
  seo: {
    titleEn: "ZOYA Egypt | Travel, events and educational journeys",
    titleAr: "زويا مصر | سفر وفعاليات ورحلات تعليمية",
    descriptionEn: "Journeys across Egypt and abroad, Umrah and Hajj, corporate travel, conferences and school trips, planned with a ZOYA consultant in Cairo.",
    descriptionAr: "رحلات داخل مصر وخارجها، وعمرة وحج، وسفر شركات ومؤتمرات ورحلات مدرسية، يخططها معك مستشار من زويا في القاهرة.",
    allowIndexing: false as boolean,
  },
};
export type SiteSettings = typeof DEFAULT_SETTINGS;
export const digits = (s: string) => s.replace(/\D/g, "");
