const crypto = require('crypto');
const config = require('../config/config');

// It is CRITICAL that this key is set as an environment variable in your production environment.
// It must be a 32-byte (256-bit) key.
// For development, you can use a hardcoded key but this is NOT secure for production.
const ENCRYPTION_KEY = config.encryptionKey; // 32 bytes
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16; // For AES, this is always 16

const logger = require('../config/logger');

class EncryptionService {
  encrypt(text) {
    if (text == null) return null;

    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, Buffer.from(ENCRYPTION_KEY), iv);
    let encrypted = cipher.update(text);
    encrypted = Buffer.concat([encrypted, cipher.final()]);
    const authTag = cipher.getAuthTag();

    // Return iv, authTag, and encrypted text as a single string
    return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
  }

  decrypt(text) {
    if (text == null) return null;

    try {
      const parts = text.split(':');
      if (parts.length !== 3) {
        throw new Error('Invalid encrypted text format');
      }

      const iv = Buffer.from(parts[0], 'hex');
      const authTag = Buffer.from(parts[1], 'hex');
      const encryptedText = Buffer.from(parts[2], 'hex');

      const decipher = crypto.createDecipheriv(ALGORITHM, Buffer.from(ENCRYPTION_KEY), iv);
      decipher.setAuthTag(authTag);

      let decrypted = decipher.update(encryptedText);
      decrypted = Buffer.concat([decrypted, decipher.final()]);

      return decrypted.toString();
    } catch (error) {
      logger.error('Decryption failed:', error);
      // Return the original text or a specific error message if decryption fails
      return '[DECRYPTION FAILED]';
    }
  }
}

module.exports = new EncryptionService();
