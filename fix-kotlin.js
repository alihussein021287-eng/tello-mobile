const { withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

module.exports = function withKotlinFix(config) {
  return withDangerousMod(config, [
    'android',
    async (config) => {
      const gradlePropsPath = path.join(config.modRequest.platformProjectRoot, 'gradle.properties');
      let content = fs.existsSync(gradlePropsPath) ? fs.readFileSync(gradlePropsPath, 'utf8') : '';
      
      // أزل kotlin.version القديم لو موجود
      content = content.replace(/kotlin\.version=.*/g, '');
      
      // أضف suppress للـ Compose Compiler
      if (!content.includes('suppressKotlinVersionCompatibilityCheck')) {
        content += '\nkotlin.version=1.9.25\nsuppressKotlinVersionCompatibilityCheck=1.9.24\n';
      }
      
      fs.writeFileSync(gradlePropsPath, content);
      console.log('✅ Kotlin fix applied to gradle.properties');
      return config;
    },
  ]);
};
