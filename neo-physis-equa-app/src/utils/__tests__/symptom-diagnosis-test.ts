import {
  DIAGNOSIS_QUESTIONS,
  rankPests,
  type DiagnosisAnswers,
} from '../symptom-diagnosis';

describe('symptom-diagnosis', () => {
  it('incluye las preguntas nuevas en el cuestionario', () => {
    const ids = DIAGNOSIS_QUESTIONS.map((question) => question.id);

    expect(ids).toEqual([
      'zona',
      'aspecto',
      'señal',
      'ubicacion',
      'color',
      'progresion',
      'ambiente',
    ]);
  });

  it('identifica acaro con las respuestas de ubicacion, color y clima', () => {
    const answers: DiagnosisAnswers = {
      zona: 'hojas',
      aspecto: 'manchas',
      señal: 'telarana',
      ubicacion: 'enves',
      color: 'amarillo',
      progresion: 'lento',
      ambiente: 'seco',
    };

    const [top] = rankPests([], answers);

    expect(top.pest.commonName).toBe('Ácaro o araña roja');
    expect(top.score).toBeGreaterThan(2);
  });

  it('identifica roya con el envés, el color anaranjado y la humedad', () => {
    const answers: DiagnosisAnswers = {
      zona: 'hojas',
      aspecto: 'manchas',
      señal: 'polvo',
      ubicacion: 'enves',
      color: 'anaranjado',
      progresion: 'lento',
      ambiente: 'humedo',
    };

    const [top] = rankPests([], answers);

    expect(top.pest.commonName).toBe('Roya foliar');
    expect(top.score).toBeGreaterThan(2);
  });
});
