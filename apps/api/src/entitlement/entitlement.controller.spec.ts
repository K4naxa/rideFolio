import { Test, TestingModule } from '@nestjs/testing';
import { EntitlementController } from './entitlement.controller';
import { EntitlementService } from './entitlement.service';

describe('EntitlementController', () => {
  let controller: EntitlementController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EntitlementController],
      providers: [EntitlementService],
    }).compile();

    controller = module.get<EntitlementController>(EntitlementController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
