const { defineConfig } = require("cypress");
const fs = require("fs");

module.exports = defineConfig({
  e2e: {
    
    downloadsFolder: "cypress/downloads",
    setupNodeEvents(on, config) {
      on("task", {
        deleteFile(filePath) {
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            return "✅ File deleted";
          }
          return "⚠️ File did not exist";
        }
      });
      return config;
    },
    experimentalStudio: true
  }
});


