/* eslint-disable @typescript-eslint/no-floating-promises */
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { setupSwagger } from './config/swagger/swagger.config';
import { CommunicationWebSocketServer } from './communication/communication.websocket';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // ✅ ADD THIS — must be before helmet()

  app.enableCors({
    origin: process.env.FRONTEND_URL ?? 'http://localhost:3001',
    credentials: true, // needed for cookies
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS', 'PUT'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'],
  });
  // Security headers
  app.use(helmet());

  // Cookie support (for refresh token in cookie strategy later)
  app.use(cookieParser());

  // Global DTO validation — strips unknown fields, transforms types
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.setGlobalPrefix('api/v1');

  setupSwagger(app);

  app.get(CommunicationWebSocketServer).bindHttpServer(app.getHttpServer());

  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
  console.log(`Application running on: ${await app.getUrl()}`);
}

bootstrap();
