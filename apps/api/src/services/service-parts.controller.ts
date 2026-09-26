import { Controller, Get } from "@nestjs/common";
import { ServiceItemService } from "./service-parts.service";
import { Session, type UserSession } from "@thallesp/nestjs-better-auth";

@Controller("services/parts")
export class ServiceItemController {
  constructor(private serviceItemService: ServiceItemService) {}

  @Get("catalog")
  async getPartCatalog() {
    return this.serviceItemService.getPartCatalog();
  }

  @Get("suggestions")
  async getPartSuggestions(@Session() userSession: UserSession) {
    return this.serviceItemService.getPartSuggestions(userSession);
  }
}
