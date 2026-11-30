import { ConfigService } from '@nestjs/config';
import { CloudinaryService } from './cloudinary.service';
import { DiagnosisService } from './diagnosis.service';

describe('DiagnosisService', () => {
  const cropId = 'crop-1';
  const ownerId = 'owner-1';

  const config = {
    get: jest.fn().mockReturnValue(undefined),
  } as unknown as ConfigService;
  const cropsService = {
    findOne: jest.fn().mockResolvedValue({
      species: 'Aguacate',
      growthStage: 'vegetativo',
    }),
  };
  const pestsService = {
    findAll: jest.fn().mockResolvedValue([]),
  };
  const cloudinaryService = {
    uploadLeafImage: jest.fn(),
  } as unknown as CloudinaryService;

  const service = new DiagnosisService(
    config,
    cropsService as never,
    pestsService as never,
    cloudinaryService,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    cropsService.findOne.mockResolvedValue({
      species: 'Aguacate',
      growthStage: 'vegetativo',
    });
    pestsService.findAll.mockResolvedValue([]);
  });

  it('usa las respuestas nuevas para priorizar acaro en el catalogo', async () => {
    const result = await service.analyze(ownerId, {
      cropId,
      answers: {
        zona: 'hojas',
        aspecto: 'manchas',
        señal: 'telarana',
        ubicacion: 'enves',
        color: 'amarillo',
        progresion: 'lento',
        ambiente: 'seco',
      },
    });

    expect(result.source).toBe('catalog');
    expect(result.matches[0].pest.commonName).toBe('Ácaro o araña roja');
    expect(result.matches[0].answered).toBeGreaterThan(2);
  });

  it('usa las respuestas nuevas para priorizar roya en el catalogo', async () => {
    const result = await service.analyze(ownerId, {
      cropId,
      answers: {
        zona: 'hojas',
        aspecto: 'manchas',
        señal: 'polvo',
        ubicacion: 'enves',
        color: 'anaranjado',
        progresion: 'lento',
        ambiente: 'humedo',
      },
    });

    expect(result.source).toBe('catalog');
    expect(result.matches[0].pest.commonName).toBe('Roya foliar');
  });
});
