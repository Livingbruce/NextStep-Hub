import appJson from "./app.json";

export default ({ config }) => {
  const expo = appJson.expo;

  return {
    ...config,
    ...expo,

    android: {
      ...expo.android,

      googleServicesFile:
        process.env.GOOGLE_SERVICES_JSON || "./google-services.json",
    },
  };
};
