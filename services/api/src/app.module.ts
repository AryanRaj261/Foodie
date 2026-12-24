import { Controller, Get, MiddlewareConsumer, Module, NestModule } from "@nestjs/common";
import { RequestIdMiddleware } from "./common/middleware/request-id.middleware";
import { DomainEventsService } from "./events/domain-events.service";
import { IntegrationsService } from "./integrations/integrations.service";
import { JobsService } from "./jobs/jobs.service";
import { OrdersModule } from "./modules/orders/orders.module";
import { AuthModule } from "./modules/auth/auth.module";
import { UsersModule } from "./modules/users/users.module";
import { RestaurantsModule } from "./modules/restaurants/restaurants.module";
import { MenusModule } from "./modules/menus/menus.module";
import { InventoryModule } from "./modules/inventory/inventory.module";
import { SearchModule } from "./modules/search/search.module";
import { CartModule } from "./modules/cart/cart.module";
import { CheckoutModule } from "./modules/checkout/checkout.module";
import { PaymentsModule } from "./modules/payments/payments.module";
import { RefundsModule } from "./modules/refunds/refunds.module";
import { DeliveryModule } from "./modules/delivery/delivery.module";
import { TrackingModule } from "./modules/tracking/tracking.module";
import { ReviewsModule } from "./modules/reviews/reviews.module";
import { FavouritesModule } from "./modules/favourites/favourites.module";
import { CouponsModule } from "./modules/coupons/coupons.module";
import { SubscriptionsModule } from "./modules/subscriptions/subscriptions.module";
import { LoyaltyModule } from "./modules/loyalty/loyalty.module";
import { WalletModule } from "./modules/wallet/wallet.module";
import { NotificationsModule } from "./modules/notifications/notifications.module";
import { SupportModule } from "./modules/support/support.module";
import { AnalyticsModule } from "./modules/analytics/analytics.module";
import { AdminModule } from "./modules/admin/admin.module";
import { AiModule } from "./modules/ai/ai.module";
@Controller()
class SystemController { @Get("health") health(){return {data:{status:"ok",service:"foodie-api",mode:process.env.NODE_ENV??"local-demo"}}} @Get("ready") ready(){return {data:{ready:true,dependencies:{postgres:"not-connected-in-local-demo",redis:"not-connected-in-local-demo",providers:"mock"}}}} }
@Module({imports:[OrdersModule,AuthModule,UsersModule,RestaurantsModule,MenusModule,InventoryModule,SearchModule,CartModule,CheckoutModule,PaymentsModule,RefundsModule,DeliveryModule,TrackingModule,ReviewsModule,FavouritesModule,CouponsModule,SubscriptionsModule,LoyaltyModule,WalletModule,NotificationsModule,SupportModule,AnalyticsModule,AdminModule,AiModule],controllers:[SystemController],providers:[DomainEventsService,JobsService,IntegrationsService]})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestIdMiddleware).forRoutes("*");
  }
}

