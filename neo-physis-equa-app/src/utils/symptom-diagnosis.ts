import type { Pest, Severity } from '../services/pests';

export interface DiagnosisOption {
    id: string;
    label: string;
    keywords: string[];


}

export interface DiagnosisQuestion {
    id: string;
    title: string;
    options: DiagnosisOption[];

}

export type DiagnosisAnswers = Record<string, string>;


export interface PestMatch {
    pest: Pest;
    score: number;
    answered: number;
}


const NOT_SURE: DiagnosisOption = { id:'no-se', label:'No estoy seguro', keywords:[] };

export const DIAGNOSIS_QUESTIONS: DiagnosisQuestion[] = [
    {
        id: 'zona',
        title: '¿Dónde ves el problema?',
        options: [
            { id: 'hojas', label: 'En las hojas', keywords: ['hoja', 'follaje', 'foliar'] },
            { id: 'tallos', label: 'En tallos o ramas', keywords: ['tallo', 'rama', 'tronco', 'brote'] },
            { id: 'frutos', label: 'En frutos o flores', keywords: ['fruto', 'flor', 'grano', 'cereza', 'mazorca'] },
            { id: 'raices', label: 'En raíces o base', keywords: ['raiz', 'raices', 'cuello', 'base', 'suelo'] },
            NOT_SURE,
        ],
    },
    {
        id: 'aspecto',
        title: '¿Cómo se ve la parte afectada?',
        options: [
            { id: 'manchas', label: 'Manchas', keywords: ['mancha', 'lesion', 'necros', 'pecas'] },
            { id: 'amarillo', label: 'Se pone amarilla', keywords: ['amarill', 'clorosis', 'palid', 'decolor'] },
            { id: 'agujeros', label: 'Agujeros o mordidas', keywords: ['agujero', 'mordid','mordedur', 'roid', 'perfor', 'comid', 'defolia', 'galeria'] },
            { id: 'marchita', label: 'Se marchita o se seca', keywords: ['marchit', 'seca', 'mustia', 'mustio', 'decaim', 'caida'] },
            NOT_SURE
        ]
    },
    {
        id: 'señal', 
        title:'¿Ves algo sobre la planta?',
        options: [
            {
                id: 'insectos',
                label: 'Insectos, larvas o gusanos',
                keywords: ['insect', 'larva', 'oruga', 'gusano', 'pulgon', 'mosca', 'trips', 'cochinilla', 'escarabajo', 'broca', 'chinche'],

   
            },
            {
                id: 'polvo',
                    label: 'Polvo, moho o pelusa',
                    keywords: ['polvo', 'moho', 'hongo', 'pelusa', 'algodon', 'ceniza', 'roya', 'mildiu', 'oidio', 'pustula'],
            },
            {
                    id: 'telarana',
                    label: 'Telarañas o puntos diminutos',
                    keywords: ['telaran', 'acaro', 'arana', 'punto', 'diminut'],
            },
            {
                    id: 'nada',
                    label: 'No veo nada encima',
                    keywords: ['pudri', 'virus', 'mosaico', 'deform', 'enanismo', 'bacteria'],
            },
            NOT_SURE,
        ],
            
    },
    {
        id: 'ubicacion',
        title: '¿Dónde empiezan las lesiones en la hoja?',
        options: [
            { id: 'bordes', label: 'En los bordes o puntas', keywords: ['borde', 'punta', 'marchit', 'seca'] },
            { id: 'centro', label: 'En el centro de la hoja', keywords: ['centro', 'concentric', 'pustul'] },
            { id: 'enves', label: 'En el envés de la hoja', keywords: ['enves', 'polvo', 'pustul', 'telaran'] },
            { id: 'toda', label: 'En toda la hoja', keywords: ['toda la hoja', 'clorosis general', 'mosaico'] },
            NOT_SURE,
        ],
    },
    {
        id: 'color',
        title: '¿Qué color predomina en la parte afectada?',
        options: [
            { id: 'amarillo', label: 'Amarillo', keywords: ['amarill', 'clorosis', 'palid'] },
            { id: 'oscuro', label: 'Marrón o negro', keywords: ['marron', 'negro', 'oscur', 'concentric'] },
            { id: 'blanco', label: 'Blanco o gris', keywords: ['blanco', 'gris', 'ceniza', 'polvo', 'oidio', 'mildiu'] },
            { id: 'anaranjado', label: 'Anaranjado', keywords: ['anaranjad', 'roya', 'pustul'] },
            NOT_SURE,
        ],
    },
    {
        id: 'progresion',
        title: '¿Cómo ha avanzado el problema?',
        options: [
            { id: 'rapido', label: 'Apareció y avanzó rápido', keywords: ['rapid', 'defolia', 'agujero', 'larva'] },
            { id: 'lento', label: 'Fue apareciendo poco a poco', keywords: ['poco a poco', 'clorosis', 'enrollad', 'amarill'] },
            { id: 'detenido', label: 'Parece estancado', keywords: ['estanc', 'lesion', 'necros'] },
            NOT_SURE,
        ],
    },
    {
        id: 'ambiente',
        title: '¿Qué clima hubo en los últimos días?',
        options: [
            { id: 'humedo', label: 'Lluvias o mucha humedad', keywords: ['humedad', 'lluvia', 'mildiu', 'roya', 'hongo'] },
            { id: 'seco', label: 'Calor y sequedad', keywords: ['seco', 'calor', 'acaro', 'telaran'] },
            { id: 'normal', label: 'Clima normal', keywords: ['clima normal', 'cultivo'] },
            NOT_SURE,
        ],
    },
];

const SEVERITY_RANK: Record<Severity, number> = { alta: 3, media: 2, baja: 1 };

const LOCAL_BASE_PESTS: Pest[] = [
  {
    id: 'local-catalog-1',
    cropId: '',
    commonName: 'Roya foliar',
    scientificName: 'Hemileia vastatrix',
    severity: 'alta',
    symptoms: [
      'Manchas amarillas en las hojas',
      'Polvo o pústulas anaranjadas en el envés',
      'Aparece poco a poco en clima humedo con lluvias',
      'Caída de hojas',
    ],
    affectedCrops: [],
    imageReferences: [],
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'local-catalog-2',
    cropId: '',
    commonName: 'Tizón temprano',
    scientificName: 'Alternaria solani',
    severity: 'media',
    symptoms: [
      'Manchas marrones oscuras concéntricas en el centro de la hoja',
      'Amarillamiento foliar en los bordes',
      'Progresa poco a poco con humedad',
      'Hojas que se secan',
    ],
    affectedCrops: [],
    imageReferences: [],
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'local-catalog-3',
    cropId: '',
    commonName: 'Gusano o larva defoliadora',
    scientificName: 'Spodoptera frugiperda',
    severity: 'alta',
    symptoms: [
      'Agujeros en el centro y bordes de las hojas',
      'Mordeduras que avanzan rapido',
      'Presencia de larvas en brotes tiernos',
    ],
    affectedCrops: [],
    imageReferences: [],
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'local-catalog-4',
    cropId: '',
    commonName: 'Pulgón o áfido',
    scientificName: 'Aphis gossypii',
    severity: 'media',
    symptoms: [
      'Hojas amarillas y enrolladas en brotes tiernos',
      'Insectos pequeños agrupados en el envés y tallos tiernos',
      'Aparece rapido en clima normal',
      'Frutos o flores afectados',
    ],
    affectedCrops: [],
    imageReferences: [],
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'local-catalog-5',
    cropId: '',
    commonName: 'Ácaro o araña roja',
    scientificName: 'Tetranychus urticae',
    severity: 'media',
    symptoms: [
      'Puntos diminutos amarillos en toda la hoja',
      'Telarañas finas en el envés',
      'Aparece en clima seco y calor',
      'Hojas que se secan',
    ],
    affectedCrops: [],
    imageReferences: [],
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'local-catalog-6',
    cropId: '',
    commonName: 'Marchitez o pudrición radicular',
    scientificName: 'Fusarium oxysporum',
    severity: 'alta',
    symptoms: [
      'Planta que se marchita por los bordes',
      'Pudrición en raíces o base del tallo',
      'Clorosis general que avanza lento',
      'No se observa nada encima de la hoja',
    ],
    affectedCrops: [],
    imageReferences: [],
    createdAt: '',
    updatedAt: '',
  },
    {
    id: 'local-catalog-7',
    cropId: '',
    commonName: 'Oídio o cenicilla polvorienta',
    scientificName: 'Erysiphe cichoracearum',
    severity: 'media',
    symptoms: [
      'Polvo blanco o ceniza gris sobre toda la hoja y tallos',
      'Manchas superficiales de oidio que aparecen poco a poco',
      'Frecuente en clima seco o clima normal',
    ],
    affectedCrops: [],
    imageReferences: [],
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'local-catalog-8',
    cropId: '',
    commonName: 'Mildiu velloso',
    scientificName: 'Peronospora spp.',
    severity: 'alta',
    symptoms: [
      'Pelusa o moho gris y blanco en el envés de la hoja',
      'Manchas amarillas y marrones en los bordes que avanzan rapido',
      'Favorecido por lluvias y mucha humedad',
    ],
    affectedCrops: [],
    imageReferences: [],
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'local-catalog-9',
    cropId: '',
    commonName: 'Broca o perforador del fruto',
    scientificName: 'Hypothenemus hampei',
    severity: 'alta',
    symptoms: [
      'Agujeros pequeños y galerias perforadas en frutos, granos o cerezas',
      'Presencia de insectos o escarabajo broca con lesiones color marron o negro',
      'Daño interno en el centro del fruto',
    ],
    affectedCrops: [],
    imageReferences: [],
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'local-catalog-10',
    cropId: '',
    commonName: 'Antracnosis de frutos y hojas',
    scientificName: 'Colletotrichum gloeosporioides',
    severity: 'alta',
    symptoms: [
      'Manchas hundidas de color marron oscuro o negro en frutos, flores y bordes de hojas',
      'Lesiones necroticas por hongo favorecidas por lluvias y humedad',
      'Secamiento de ramas y pudricion localizada',
    ],
    affectedCrops: [],
    imageReferences: [],
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'local-catalog-11',
    cropId: '',
    commonName: 'Cochinilla harinosa o mosca blanca',
    scientificName: 'Planococcus citri',
    severity: 'baja',
    symptoms: [
      'Insectos cubiertos de algodon blanco en tallos, ramas y envés de las hojas',
      'Clorosis y amarillamiento que aparece poco a poco en clima seco o clima normal',
      'Debilitamiento de brotes por cochinilla o mosca',
    ],
    affectedCrops: [],
    imageReferences: [],
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'local-catalog-12',
    cropId: '',
    commonName: 'Virus del mosaico foliar',
    scientificName: 'Potyvirus spp.',
    severity: 'media',
    symptoms: [
      'Mosaico amarillo y decoloracion distribuida en toda la hoja',
      'Deformacion foliar y enanismo por virus sin insectos visibles encima',
      'Crecimiento estancado del cultivo en clima normal',
    ],
    affectedCrops: [],
    imageReferences: [],
    createdAt: '',
    updatedAt: '',
  },
];

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[áàä]/g, 'a')
    .replace(/[éèë]/g, 'e')
    .replace(/[íìï]/g, 'i')
    .replace(/[óòö]/g, 'o')
    .replace(/[úùü]/g, 'u')
    .replace(/ñ/g, 'n');
}

export function rankPests(pests: Pest[], answers: DiagnosisAnswers, limit = 3): PestMatch[] {
  const existingNames = new Set(pests.map((p) => normalizeText(p.commonName)));
  const pool = [
    ...pests,
    ...LOCAL_BASE_PESTS.filter((item) => !existingNames.has(normalizeText(item.commonName))),
  ];

  const selected = DIAGNOSIS_QUESTIONS.map((q) =>
    q.options.find((o) => o.id === answers[q.id]),
  ).filter((o): o is DiagnosisOption => o !== undefined && o.keywords.length > 0);

  if (selected.length === 0) {
    return pool.slice(0, limit).map((pest) => ({ pest, score: 1, answered: 1 }));
  }

  const matches = pool
    .map((pest) => {
      const text = normalizeText(
        [pest.commonName, pest.scientificName ?? '', ...pest.symptoms].join(' '),
      );
      const score = selected.filter((option) =>
        option.keywords.some((k) => text.includes(k)),
      ).length;
      return { pest, score, answered: selected.length };
    })
    .filter((match) => match.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        SEVERITY_RANK[b.pest.severity] - SEVERITY_RANK[a.pest.severity] ||
        a.pest.commonName.localeCompare(b.pest.commonName),
    )
    .slice(0, limit);

  if (matches.length > 0) {
    return matches;
  }

  return pool.slice(0, 2).map((pest) => ({
    pest,
    score: 1,
    answered: selected.length,
  }));
}