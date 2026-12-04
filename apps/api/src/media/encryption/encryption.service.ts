import { Injectable, InternalServerErrorException, Logger, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import * as crypto from "crypto";
import { Decipheriv } from "node:crypto";
import { Readable } from "stream";

/** The encryption fields needed to decrypt a file — any model with these fields works */
export type EncryptedFileData = {
  encryptedDek: Uint8Array | null;
  dekIv: Uint8Array | null;
  dekAuthTag: Uint8Array | null;
  fileIv: Uint8Array | null;
  fileAuthTag: Uint8Array | null;
};

// --- DO NOT TOUCH — changing these breaks decryption of all existing files ---
const ALGORITHM = "aes-256-gcm"; // Authenticated encryption: encrypts + detects tampering
const IV_LENGTH = 12; // 12 bytes — required by AES-GCM spec
const DEK_LENGTH = 32; // 32 bytes = 256 bits — required by AES-256
const AUTH_TAG_LENGTH = 16; // 16 bytes — GCM tamper-detection tag
const HKDF_SALT = "ridefolio-file-kek"; // App namespace — ensures our derivation is unique
// DO NOT TOUCH — to rotate keys, write a migration script that re-wraps all DEKs with the new KEK.
// Changing this without re-wrapping makes all existing files permanently undecryptable.
const HKDF_INFO = "v1";
// --- END DO NOT TOUCH ---

@Injectable()
export class EncryptionService implements OnModuleInit {
  private readonly logger = new Logger(EncryptionService.name);
  private kek: Buffer | null = null;
  constructor(private readonly config: ConfigService) {}

  onModuleInit(): any {
    const masterKeyHex = this.config.get<string>("ENCRYPTION_MASTER_KEY");
    if (!masterKeyHex) {
      throw new Error("ENCRYPTION_MASTER_KEY is not set. All file operations require encryption.");
    }
    if (masterKeyHex.length !== 64) {
      throw new Error("ENCRYPTION_MASTER_KEY must be exactly 64 hex characters (32 bytes).");
    }

    // Convert hex string to raw bytes (64 hex chars = 32 bytes)
    const masterKey = Buffer.from(masterKeyHex, "hex");
    this.kek = Buffer.from(crypto.hkdfSync("sha256", masterKey, HKDF_SALT, HKDF_INFO, DEK_LENGTH));

    masterKey.fill(0);

    this.logger.log("Encryption initialized");
  }

  encryptBuffer(buffer: Buffer) {
    const kek = this.ensureReady();

    const dek = crypto.randomBytes(DEK_LENGTH);
    const fileIv = crypto.randomBytes(IV_LENGTH);

    // Encrypt the file using random dek and iv
    const cipher = crypto.createCipheriv(ALGORITHM, dek, fileIv, {
      authTagLength: AUTH_TAG_LENGTH,
    });
    const encryptedBlob = Buffer.concat([cipher.update(buffer), cipher.final()]);
    const fileAuthTag = cipher.getAuthTag();

    // Encrypt the DEK using global kek and random iv
    const dekIv = crypto.randomBytes(IV_LENGTH);
    const dekCipher = crypto.createCipheriv(ALGORITHM, kek, dekIv, {
      authTagLength: AUTH_TAG_LENGTH,
    });
    const encryptedDek = Buffer.concat([dekCipher.update(dek), dekCipher.final()]);
    const dekAuthTag = dekCipher.getAuthTag();

    // zero out the dek from memory
    dek.fill(0);

    return {
      encryptedBlob,
      encryptedDek,
      fileIv,
      fileAuthTag,
      dekIv,
      dekAuthTag,
    };
  }

  decryptFile(buffer: Buffer, encryptedFile: EncryptedFileData) {
    if (!encryptedFile.encryptedDek || !encryptedFile.dekIv) {
      return buffer; // File is not encrypted, return as-is
    }

    const fileDecipher = this.getDecipherer(encryptedFile);
    return Buffer.concat([fileDecipher.update(buffer), fileDecipher.final()]);
  }

  getDecryptStream(s3Stream: Readable, encryptedFile: EncryptedFileData): Readable {
    if (!encryptedFile.encryptedDek || !encryptedFile.dekIv) {
      return s3Stream; // File is not encrypted, return as-is
    }
    const fileDecipher = this.getDecipherer(encryptedFile);
    return s3Stream.pipe(fileDecipher);
  }

  private getDecipherer(encryptedFile: EncryptedFileData): Decipheriv {
    const kek = this.ensureReady();
    if (
      !encryptedFile.encryptedDek ||
      !encryptedFile.dekIv ||
      !encryptedFile.dekAuthTag ||
      !encryptedFile.fileIv ||
      !encryptedFile.fileAuthTag
    ) {
      throw new InternalServerErrorException("Encrypted file is missing encryption metadata");
    }
    const dekIv = Buffer.from(encryptedFile.dekIv);
    const encryptedDek = Buffer.from(encryptedFile.encryptedDek);

    const dekDecipher = crypto.createDecipheriv(ALGORITHM, kek, dekIv, {
      authTagLength: AUTH_TAG_LENGTH,
    });

    // Validate the DEK auth tag
    dekDecipher.setAuthTag(encryptedFile.dekAuthTag);

    const dek = Buffer.concat([dekDecipher.update(encryptedDek), dekDecipher.final()]);

    //   Use the decrypted dek to decrypt the buffer
    const fileIv = Buffer.from(encryptedFile.fileIv);
    const fileDecipher = crypto.createDecipheriv(ALGORITHM, dek, fileIv, {
      authTagLength: AUTH_TAG_LENGTH,
    });
    fileDecipher.setAuthTag(encryptedFile.fileAuthTag);

    // zero out the dek from memory
    dek.fill(0);

    return fileDecipher;
  }

  private ensureReady() {
    const kek = this.kek;
    if (!kek) {
      throw new InternalServerErrorException("Encryption service is not configured. Set ENCRYPTION_MASTER_KEY.");
    }
    return kek;
  }
}
