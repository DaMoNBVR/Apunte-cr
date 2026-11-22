import { Pressable, Text } from 'react-native';
import { styles } from './PanelMaestroScreen.styles';

interface Props {
  label: string;
  selected: boolean;
  onPress: () => void;
}

export default function OpcionNegocio({ label, selected, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.option, selected && styles.optionSelected]}
    >
      <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
        {label}
      </Text>
    </Pressable>
  );
}
