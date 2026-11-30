import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { json, urlencoded } from 'express';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bodyParser: false });

  app.use(json({ limit: '10mb' }));
  app.use(urlencoded({ extended: true, limit: '10mb' }));

  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }),
  );

  const configService = app.get(ConfigService);
  const rawCorsOrigins = configService.get<string>('CORS_ORIGINS')?.trim();
  const allowedOrigins = rawCorsOrigins
    ? rawCorsOrigins
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean)
    : [
        'http://localhost:3000',
        'http://localhost:8081',
        'http://localhost:19006',
      ];

  // Habilitar CORS solo a los dominios configurados
  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
  });

  // JSON para la app: sin ETag ni respuestas 304 condicionales.
  app.getHttpAdapter().getInstance().disable('etag');

  const port = configService.get<number>('PORT') || 8080;

  await app.listen(port, '0.0.0.0');
  console.log(`Aplicación corriendo en: http://localhost:${port}`);
}
void bootstrap();
