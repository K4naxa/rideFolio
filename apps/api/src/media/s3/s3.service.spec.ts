import { Test, TestingModule } from '@nestjs/testing';
import { ConfigModule } from '@nestjs/config';
import { S3Service } from './s3.service';
import { Readable } from 'stream';

/**
 * Integration tests for S3Service — hits the real Hetzner S3 bucket.
 * Requires S3_* env vars to be set. Tests clean up after themselves.
 */
describe('S3Service (integration)', () => {
  let service: S3Service;
  const uploadedKeys: string[] = [];

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [ConfigModule.forRoot()],
      providers: [S3Service],
    }).compile();

    service = module.get<S3Service>(S3Service);
    service.onModuleInit();
  });

  afterAll(async () => {
    // Clean up all test files
    for (const key of uploadedKeys) {
      try {
        await service.delete(key);
      } catch {
        // Ignore cleanup errors
      }
    }
  });

  function testKey(): string {
    const key = `test/${crypto.randomUUID()}`;
    uploadedKeys.push(key);
    return key;
  }

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should upload a file', async () => {
    const key = testKey();
    const buffer = Buffer.from('hello s3');

    await expect(service.upload(key, buffer)).resolves.not.toThrow();
  });

  it('should download an uploaded file as a stream', async () => {
    const key = testKey();
    const content = 'stream test content';
    await service.upload(key, Buffer.from(content));

    const stream = await service.downloadStream(key);
    expect(stream).toBeInstanceOf(Readable);

    // Read the stream to verify content
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    const result = Buffer.concat(chunks).toString('utf-8');
    expect(result).toBe(content);
  });

  it('should delete a file', async () => {
    const key = testKey();
    await service.upload(key, Buffer.from('delete me'));

    await expect(service.delete(key)).resolves.not.toThrow();

    // Downloading deleted file should throw
    await expect(service.downloadStream(key)).rejects.toThrow();
  });

  it('should handle binary data correctly', async () => {
    const key = testKey();
    // Create a buffer with all byte values 0-255
    const binary = Buffer.alloc(256);
    for (let i = 0; i < 256; i++) binary[i] = i;

    await service.upload(key, binary);

    const stream = await service.downloadStream(key);
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    const result = Buffer.concat(chunks);

    expect(result).toEqual(binary);
  });
});
