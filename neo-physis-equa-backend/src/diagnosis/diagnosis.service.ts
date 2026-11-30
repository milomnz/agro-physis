import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CropsService } from '../crops/crops.service';
import { PestsService } from '../pests/pests.service';
import { Severity } from '../pests/entities/pest.entity';
import { CloudinaryService } from './cloudinary.service';
import { AnalyzeDiagnosisDto } from './dto/analyze-diagnosis.dto';

export interface DiagnosisPestCandidate {
  id: string;
  cropId: string;
  commonName: string;
  scientificName: string | null;
  severity: Severity;
  symptoms: string[];
  affectedCrops: string[];
  imageReferences: string[];
}

export interface DiagnosisMatchItem {
  pest: DiagnosisPestCandidate;
  score: number;
  answered: number;
}

export interface DiagnosisAnalysisResult {
  imageUrl: string | null;
  source: 'gemini' | 'catalog';
  matches: DiagnosisMatchItem[];
}

interface GeminiCandidateResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string; thought?: boolean }>;
    };
  }>;
}

interface GeminiRawMatch {
  commonName?: unknown;
  scientificName?: unknown;
  severity?: unknown;
  symptoms?: unknown;
  score?: unknown;
}

const QUESTION_LABELS: Record<
  string,
  Record<string, { label: string; keywords: string[] }>
> = {
  zona: {
    hojas: { label: 'En las hojas', keywords: ['hoja', 'follaje', 'foliar'] },
    tallos: {
      label: 'En tallos o ramas',
      keywords: ['tallo', 'rama', 'tronco', 'brote'],
    },
    frutos: {
      label: 'En frutos o flores',
      keywords: ['fruto', 'flor', 'grano', 'cereza', 'mazorca'],
    },
    raices: {
      label: 'En raíces o base',
      keywords: ['raiz', 'raices', 'cuello', 'base', 'suelo'],
    },
  },
  aspecto: {
    manchas: {
      label: 'Manchas',
      keywords: ['mancha', 'lesion', 'necros', 'pecas'],
    },
    amarillo: {
      label: 'Se pone amarilla',
      keywords: ['amarill', 'clorosis', 'palid', 'decolor'],
    },
    agujeros: {
      label: 'Agujeros o mordidas',
      keywords: [
        'agujero',
        'mordid',
        'mordedur',
        'roid',
        'perfor',
        'comid',
        'defolia',
        'galeria',
      ],
    },
    marchita: {
      label: 'Se marchita o se seca',
      keywords: ['marchit', 'seca', 'mustia', 'mustio', 'decaim', 'caida'],
    },
  },
  señal: {
    insectos: {
      label: 'Insectos, larvas o gusanos',
      keywords: [
        'insect',
        'larva',
        'oruga',
        'gusano',
        'pulgon',
        'mosca',
        'trips',
        'cochinilla',
        'escarabajo',
        'broca',
        'chinche',
      ],
    },
    polvo: {
      label: 'Polvo, moho o pelusa',
      keywords: [
        'polvo',
        'moho',
        'hongo',
        'pelusa',
        'algodon',
        'ceniza',
        'roya',
        'mildiu',
        'oidio',
        'pustula',
      ],
    },
    telarana: {
      label: 'Telarañas o puntos diminutos',
      keywords: ['telaran', 'acaro', 'arana', 'punto', 'diminut'],
    },
    nada: {
      label: 'No veo nada encima',
      keywords: ['pudri', 'virus', 'mosaico', 'deform', 'enanismo', 'bacteria'],
    },
  },
  ubicacion: {
    bordes: {
      label: 'En los bordes o puntas',
      keywords: ['borde', 'punta', 'marchit', 'seca'],
    },
    centro: {
      label: 'En el centro de la hoja',
      keywords: ['centro', 'concentric', 'pustul'],
    },
    enves: {
      label: 'En el envés de la hoja',
      keywords: ['enves', 'polvo', 'pustul', 'telaran'],
    },
    toda: {
      label: 'En toda la hoja',
      keywords: ['toda la hoja', 'clorosis general', 'mosaico'],
    },
  },
  color: {
    amarillo: {
      label: 'Amarillo',
      keywords: ['amarill', 'clorosis', 'palid'],
    },
    oscuro: {
      label: 'Marrón o negro',
      keywords: ['marron', 'negro', 'oscur', 'concentric'],
    },
    blanco: {
      label: 'Blanco o gris',
      keywords: ['blanco', 'gris', 'ceniza', 'polvo', 'oidio', 'mildiu'],
    },
    anaranjado: {
      label: 'Anaranjado',
      keywords: ['anaranjad', 'roya', 'pustul'],
    },
  },
  progresion: {
    rapido: {
      label: 'Apareció y avanzó rápido',
      keywords: ['rapid', 'defolia', 'agujero', 'larva'],
    },
    lento: {
      label: 'Fue apareciendo poco a poco',
      keywords: ['poco a poco', 'clorosis', 'enrollad', 'amarill'],
    },
    detenido: {
      label: 'Parece estancado',
      keywords: ['estanc', 'lesion', 'necros'],
    },
  },
  ambiente: {
    humedo: {
      label: 'Lluvias o mucha humedad',
      keywords: ['humedad', 'lluvia', 'mildiu', 'roya', 'hongo'],
    },
    seco: {
      label: 'Calor y sequedad',
      keywords: ['seco', 'calor', 'acaro', 'telaran'],
    },
    normal: {
      label: 'Clima normal',
      keywords: ['clima normal', 'cultivo'],
    },
  },
};

const BASE_PEST_CATALOG: Array<
  Omit<DiagnosisPestCandidate, 'id' | 'cropId' | 'imageReferences'>
> = [
  {
    commonName: 'Roya foliar',
    scientificName: 'Hemileia vastatrix',
    severity: Severity.ALTA,
    symptoms: [
      'Manchas amarillas en las hojas',
      'Polvo o pústulas anaranjadas en el envés',
      'Aparece poco a poco en clima humedo con lluvias',
      'Caída de hojas',
    ],
    affectedCrops: [],
  },
  {
    commonName: 'Tizón temprano',
    scientificName: 'Alternaria solani',
    severity: Severity.MEDIA,
    symptoms: [
      'Manchas marrones oscuras concéntricas en el centro de la hoja',
      'Amarillamiento foliar en los bordes',
      'Progresa poco a poco con humedad',
      'Hojas que se secan',
    ],
    affectedCrops: [],
  },
  {
    commonName: 'Gusano o larva defoliadora',
    scientificName: 'Spodoptera frugiperda',
    severity: Severity.ALTA,
    symptoms: [
      'Agujeros en el centro y bordes de las hojas',
      'Mordeduras que avanzan rapido',
      'Presencia de larvas en brotes tiernos',
    ],
    affectedCrops: [],
  },
  {
    commonName: 'Pulgón o áfido',
    scientificName: 'Aphis gossypii',
    severity: Severity.MEDIA,
    symptoms: [
      'Hojas amarillas y enrolladas en brotes tiernos',
      'Insectos pequeños agrupados en el envés y tallos tiernos',
      'Aparece rapido en clima normal',
      'Frutos o flores afectados',
    ],
    affectedCrops: [],
  },
  {
    commonName: 'Ácaro o araña roja',
    scientificName: 'Tetranychus urticae',
    severity: Severity.MEDIA,
    symptoms: [
      'Puntos diminutos amarillos en toda la hoja',
      'Telarañas finas en el envés',
      'Aparece en clima seco y calor',
      'Hojas que se secan',
    ],
    affectedCrops: [],
  },
  {
    commonName: 'Marchitez o pudrición radicular',
    scientificName: 'Fusarium oxysporum',
    severity: Severity.ALTA,
    symptoms: [
      'Planta que se marchita por los bordes',
      'Pudrición en raíces o base del tallo',
      'Clorosis general que avanza lento',
      'No se observa nada encima de la hoja',
    ],
    affectedCrops: [],
  },
    {
    commonName: 'Oídio o cenicilla polvorienta',
    scientificName: 'Erysiphe cichoracearum',
    severity: Severity.MEDIA,
    symptoms: [
      'Polvo blanco o ceniza gris sobre toda la hoja y tallos',
      'Manchas superficiales de oidio que aparecen poco a poco',
      'Frecuente en clima seco o clima normal',
    ],
    affectedCrops: [],
  },
  {
    commonName: 'Mildiu velloso',
    scientificName: 'Peronospora spp.',
    severity: Severity.ALTA,
    symptoms: [
      'Pelusa o moho gris y blanco en el envés de la hoja',
      'Manchas amarillas y marrones en los bordes que avanzan rapido',
      'Favorecido por lluvias y mucha humedad',
    ],
    affectedCrops: [],
  },
  {
    commonName: 'Broca o perforador del fruto',
    scientificName: 'Hypothenemus hampei',
    severity: Severity.ALTA,
    symptoms: [
      'Agujeros pequeños y galerias perforadas en frutos, granos o cerezas',
      'Presencia de insectos o escarabajo broca con lesiones color marron o negro',
      'Daño interno en el centro del fruto',
    ],
    affectedCrops: [],
  },
  {
    commonName: 'Antracnosis de frutos y hojas',
    scientificName: 'Colletotrichum gloeosporioides',
    severity: Severity.ALTA,
    symptoms: [
      'Manchas hundidas de color marron oscuro o negro en frutos, flores y bordes de hojas',
      'Lesiones necroticas por hongo favorecidas por lluvias y humedad',
      'Secamiento de ramas y pudricion localizada',
    ],
    affectedCrops: [],
  },
  {
    commonName: 'Cochinilla harinosa o mosca blanca',
    scientificName: 'Planococcus citri',
    severity: Severity.BAJA,
    symptoms: [
      'Insectos cubiertos de algodon blanco en tallos, ramas y envés de las hojas',
      'Clorosis y amarillamiento que aparece poco a poco en clima seco o clima normal',
      'Debilitamiento de brotes por cochinilla o mosca',
    ],
    affectedCrops: [],
  },
  {
    commonName: 'Virus del mosaico foliar',
    scientificName: 'Potyvirus spp.',
    severity: Severity.MEDIA,
    symptoms: [
      'Mosaico amarillo y decoloracion distribuida en toda la hoja',
      'Deformacion foliar y enanismo por virus sin insectos visibles encima',
      'Crecimiento estancado del cultivo en clima normal',
    ],
    affectedCrops: [],
  },
];

const SEVERITY_WEIGHT: Record<Severity, number> = {
  [Severity.ALTA]: 3,
  [Severity.MEDIA]: 2,
  [Severity.BAJA]: 1,
};

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[áàä]/g, 'a')
    .replace(/[éèë]/g, 'e')
    .replace(/[íìï]/g, 'i')
    .replace(/[óòö]/g, 'o')
    .replace(/[úùü]/g, 'u')
    .replace(/ñ/g, 'n');
}

@Injectable()
export class DiagnosisService {
  private readonly logger = new Logger(DiagnosisService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly cropsService: CropsService,
    private readonly pestsService: PestsService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  async analyze(
    ownerId: string,
    dto: AnalyzeDiagnosisDto,
  ): Promise<DiagnosisAnalysisResult> {
    const crop = await this.cropsService.findOne(dto.cropId, ownerId);
    const existingPests = await this.pestsService.findAll(ownerId, dto.cropId);

    const answeredEntries = this.extractAnsweredOptions(dto.answers);
    const answeredCount = Math.max(answeredEntries.length, 1);

    const [imageUrl, geminiMatches] = await Promise.all([
      dto.imageBase64
        ? this.cloudinaryService.uploadLeafImage(dto.imageBase64, dto.mimeType)
        : Promise.resolve(null),
      this.analyzeWithGemini(
        crop.species,
        crop.growthStage,
        answeredEntries.map((item) => item.label),
        answeredCount,
        dto.cropId,
        dto.imageBase64,
        dto.mimeType,
      ),
    ]);

    const attachImage = (items: DiagnosisMatchItem[]): DiagnosisMatchItem[] =>
      items.map((item) => ({
        ...item,
        pest: {
          ...item.pest,
          imageReferences: imageUrl ? [imageUrl] : item.pest.imageReferences,
        },
      }));

    if (geminiMatches && geminiMatches.length > 0) {
      return {
        imageUrl,
        source: 'gemini',
        matches: attachImage(geminiMatches),
      };
    }

    const fallbackMatches = this.rankCatalog(
      existingPests.map((p) => ({
        id: p.id,
        cropId: p.cropId,
        commonName: p.commonName,
        scientificName: p.scientificName ?? null,
        severity: p.severity,
        symptoms: p.symptoms ?? [],
        affectedCrops: p.affectedCrops ?? [],
        imageReferences: p.imageReferences ?? [],
      })),
      dto.cropId,
      crop.species,
      answeredEntries,
    );

    return {
      imageUrl,
      source: 'catalog',
      matches: attachImage(fallbackMatches),
    };
  }

  private extractAnsweredOptions(
    answers: Record<string, string> | undefined,
  ): Array<{ label: string; keywords: string[] }> {
    if (!answers) return [];
    const list: Array<{ label: string; keywords: string[] }> = [];

    for (const [questionId, optionId] of Object.entries(answers)) {
      const option = QUESTION_LABELS[questionId]?.[optionId];
      if (option) {
        list.push(option);
      }
    }

    return list;
  }

  private async analyzeWithGemini(
    species: string,
    growthStage: string,
    symptomLabels: string[],
    answeredCount: number,
    cropId: string,
    imageBase64?: string,
    mimeType = 'image/jpeg',
  ): Promise<DiagnosisMatchItem[] | null> {
    const apiKey = this.configService.get<string>('GEMINI_API_KEY')?.trim();
    if (!apiKey) {
      return null;
    }

    const prompt = [
      'Eres un fitopatólogo experto en agricultura latinoamericana.',
      `Cultivo: "${species}" (etapa: ${growthStage}).`,
      symptomLabels.length > 0
        ? `Síntomas observados por el agricultor: ${symptomLabels.join('; ')}.`
        : 'El agricultor solicita diagnóstico visual de la planta.',
      'Devuelve únicamente un arreglo JSON con entre 1 y 3 plagas o enfermedades probables ordenadas de mayor a menor probabilidad.',
      'Cada elemento del arreglo debe tener exactamente estas propiedades:',
      '- "commonName": nombre común claro en español (ej. "Roya del cafeto")',
      '- "scientificName": nombre científico en latín (ej. "Hemileia vastatrix")',
      '- "severity": únicamente "baja", "media" o "alta"',
      '- "symptoms": arreglo de 2 a 4 síntomas claros en español',
      `- "score": número entero entre 1 y ${answeredCount} indicando cuántos síntomas coinciden`,
    ].join('\n');

    const parts: Array<Record<string, unknown>> = [{ text: prompt }];

    if (imageBase64) {
      const cleanBase64 = imageBase64
        .replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '')
        .trim();
      if (cleanBase64) {
        parts.push({
          inlineData: {
            mimeType: mimeType || 'image/jpeg',
            data: cleanBase64,
          },
        });
      }
    }

    const configuredModel = this.configService
      .get<string>('GEMINI_MODEL')
      ?.trim();
    const candidateModels = configuredModel
      ? [configuredModel, 'gemini-3.8-flash']
      : ['gemini-3.8-flash', 'gemini-3.8-flash'];
    const isVertexExpressKey = apiKey.startsWith('AQ.');

    try {
      let payload: GeminiCandidateResponse | null = null;

      for (let attempt = 0; attempt < candidateModels.length; attempt++) {
        const modelName = candidateModels[attempt];
        const endpoint = isVertexExpressKey
          ? `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(apiKey)}`
          : `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(apiKey)}`;

        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(50000),
          body: JSON.stringify({
            contents: [{ role: 'user', parts }],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: 'application/json',
              thinkingConfig: {
                thinkingBudget: 0,
              },
            },
          }),
        });

        if (response.ok) {
          payload = (await response.json()) as GeminiCandidateResponse;
          break;
        }

        const errorText = await response.text().catch(() => '');
        this.logger.warn(
          `Intento ${attempt + 1}/${candidateModels.length} (${modelName}) respondió ${response.status} (${errorText.slice(0, 140)}).`,
        );

        if (response.status === 503 || response.status === 429) {
          await new Promise((resolve) => setTimeout(resolve, 1000));
          continue;
        }
      }

      if (!payload) {
        this.logger.warn(
          'Todos los intentos a Gemini fallaron. Usando catálogo local.',
        );
        return null;
      }

      const candidateParts = payload.candidates?.[0]?.content?.parts ?? [];
      const textPart =
        [...candidateParts]
          .reverse()
          .find(
            (p) =>
              !p.thought &&
              typeof p.text === 'string' &&
              p.text.trim().length > 0,
          ) ??
        candidateParts.find(
          (p) => typeof p.text === 'string' && p.text.trim().length > 0,
        );

      const rawText = textPart?.text
        ?.replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      if (!rawText) {
        this.logger.warn(
          'Gemini respondió sin texto útil. Usando catálogo local.',
        );
        return null;
      }

      const parsed = JSON.parse(rawText) as unknown;
      let list: GeminiRawMatch[] = [];
      if (Array.isArray(parsed)) {
        list = parsed as GeminiRawMatch[];
      } else if (parsed && typeof parsed === 'object') {
        const obj = parsed as Record<string, unknown>;
        const nestedArray = Object.values(obj).find((val) =>
          Array.isArray(val),
        );
        if (Array.isArray(nestedArray)) {
          list = nestedArray as GeminiRawMatch[];
        } else if (typeof obj.commonName === 'string') {
          list = [obj as GeminiRawMatch];
        }
      }

      if (list.length === 0) {
        this.logger.warn(
          `Gemini devolvió JSON sin elementos: ${rawText.slice(0, 140)}`,
        );
        return null;
      }

      this.logger.log(
        `Diagnóstico generado con Gemini: ${list.length} plaga(s) probable(s).`,
      );

      return list.slice(0, 3).map((item, idx) => {
        const rawSeverity =
          typeof item.severity === 'string'
            ? item.severity.toLowerCase()
            : 'media';
        const severity: Severity =
          rawSeverity === 'alta'
            ? Severity.ALTA
            : rawSeverity === 'baja'
              ? Severity.BAJA
              : Severity.MEDIA;

        const symptoms = Array.isArray(item.symptoms)
          ? item.symptoms.filter(
              (s): s is string => typeof s === 'string' && s.trim().length > 0,
            )
          : symptomLabels;

        const rawScore =
          typeof item.score === 'number'
            ? Math.round(item.score)
            : answeredCount - idx;
        const score = Math.min(Math.max(rawScore, 1), answeredCount);

        return {
          pest: {
            id: `gemini-${idx + 1}`,
            cropId,
            commonName:
              typeof item.commonName === 'string' && item.commonName.trim()
                ? item.commonName.trim()
                : `Plaga probable ${idx + 1}`,
            scientificName:
              typeof item.scientificName === 'string' &&
              item.scientificName.trim()
                ? item.scientificName.trim()
                : null,
            severity,
            symptoms,
            affectedCrops: [species],
            imageReferences: [],
          },
          score,
          answered: answeredCount,
        };
      });
    } catch (error) {
      this.logger.warn(
        `No se pudo completar la consulta a Gemini: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return null;
    }
  }

  private rankCatalog(
    userPests: DiagnosisPestCandidate[],
    cropId: string,
    species: string,
    answeredEntries: Array<{ label: string; keywords: string[] }>,
  ): DiagnosisMatchItem[] {
    const baseCandidates: DiagnosisPestCandidate[] = BASE_PEST_CATALOG.map(
      (item, index) => ({
        ...item,
        id: `catalog-${index + 1}`,
        cropId,
        affectedCrops: [species],
        imageReferences: [],
      }),
    );

    const existingNames = new Set(
      userPests.map((p) => normalizeText(p.commonName)),
    );
    const combined = [
      ...userPests,
      ...baseCandidates.filter(
        (c) => !existingNames.has(normalizeText(c.commonName)),
      ),
    ];

    if (answeredEntries.length === 0) {
      return combined.slice(0, 3).map((pest) => ({
        pest,
        score: 1,
        answered: 1,
      }));
    }

    const scored = combined
      .map((pest) => {
        const text = normalizeText(
          [pest.commonName, pest.scientificName ?? '', ...pest.symptoms].join(
            ' ',
          ),
        );
        const score = answeredEntries.filter((option) =>
          option.keywords.some((kw) => text.includes(kw)),
        ).length;
        return { pest, score, answered: answeredEntries.length };
      })
      .filter((item) => item.score > 0)
      .sort(
        (a, b) =>
          b.score - a.score ||
          SEVERITY_WEIGHT[b.pest.severity] - SEVERITY_WEIGHT[a.pest.severity] ||
          a.pest.commonName.localeCompare(b.pest.commonName),
      );

    if (scored.length > 0) {
      return scored.slice(0, 3);
    }

    return combined.slice(0, 2).map((pest) => ({
      pest,
      score: 1,
      answered: answeredEntries.length,
    }));
  }
}
