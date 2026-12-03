import { Injectable } from "@nestjs/common";
import { ServiceItemView } from "@repo/validation";
import { ServiceItemGetPayload, ServiceItemInclude } from "prisma/generated/models";

import { FileTransformerService } from "src/media/files/file-transformer.service";

@Injectable()
export class ServiceItemTransformer {
  constructor(private readonly fileTransformer: FileTransformerService) {}

  DBInclude_ServiceItem() {
    return {
      attachments: {
        select: this.fileTransformer.DBSelect_AssetWithFiles(),
      },
    } satisfies ServiceItemInclude;
  }

  toViewFormat(item: DB_ServiceItem): ServiceItemView {
    return {
      id: item.id,
      rawPartName: item.rawPartName,
      productName: item.productName,
      canonicalPartId: item.canonicalPartId,
      notes: item.notes,
      cost: item.cost,
      positions: item.positions,
      attachments: this.fileTransformer.toMediaAssets(item.attachments),
    };
  }
}

type DB_ServiceItem = ServiceItemGetPayload<{
  include: ReturnType<ServiceItemTransformer["DBInclude_ServiceItem"]>;
}>;
