import { Text, View } from 'react-native';
import type { Negocio } from '../types/models';
import { DURACION_PLAN_DIAS } from './negocioFormUtils';
import OpcionNegocio from './OpcionNegocio';
import { styles } from './PanelMaestroScreen.styles';

const planes: { value: Negocio['plan']; label: string }[] = [
  { value: 'prueba', label: 'Prueba' },
  { value: 'mensual', label: 'Mensual' },
  { value: 'anual', label: 'Anual' },
];

interface Props {
  plan: Negocio['plan'];
  onChange: (plan: Negocio['plan']) => void;
}

export default function SelectorPlanNegocio({ plan, onChange }: Props) {
  return (
    <>
      <Text style={styles.label}>Plan</Text>
      <View style={styles.options} testID="business-plan">
        {planes.map((opcion) => (
          <OpcionNegocio
            key={opcion.value}
            label={opcion.label}
            onPress={() => onChange(opcion.value)}
            selected={plan === opcion.value}
          />
        ))}
      </View>
      <Text style={styles.label}>
        Duración: {DURACION_PLAN_DIAS[plan]} días naturales. Vence al final del día en Costa Rica.
      </Text>
    </>
  );
}
