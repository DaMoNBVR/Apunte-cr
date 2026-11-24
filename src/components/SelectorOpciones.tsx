import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export interface Opcion<T extends string> {
  value: T;
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
}

interface SelectorOpcionesProps<T extends string> {
  label: string;
  opciones: Opcion<T>[];
  valor: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  testID?: string;
}

export default function SelectorOpciones<T extends string>({
  label,
  opciones,
  valor,
  onChange,
  disabled = false,
  testID,
}: SelectorOpcionesProps<T>) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.options}>
        {opciones.map((opcion) => {
          const seleccionado = opcion.value === valor;
          return (
            <Pressable
              accessibilityRole="radio"
              accessibilityState={{ checked: seleccionado, disabled }}
              disabled={disabled}
              key={opcion.value}
              onPress={() => onChange(opcion.value)}
              style={[
                styles.option,
                seleccionado && styles.selected,
                disabled && styles.disabled,
              ]}
              testID={testID ? `${testID}-${opcion.value}` : undefined}
            >
              {opcion.icon ? (
                <Ionicons
                  color={seleccionado ? '#06665F' : '#52606D'}
                  name={opcion.icon}
                  size={18}
                />
              ) : null}
              <Text style={[styles.optionText, seleccionado && styles.selectedText]}>
                {opcion.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    marginBottom: 20,
  },
  label: {
    marginBottom: 8,
    color: '#243B53',
    fontSize: 15,
    fontWeight: '600',
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  option: {
    minHeight: 44,
    minWidth: 96,
    flexDirection: 'row',
    gap: 7,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#BCCCDC',
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
  },
  selected: {
    borderColor: '#087E75',
    backgroundColor: '#E6F4F1',
  },
  disabled: {
    opacity: 0.6,
  },
  optionText: {
    color: '#334E68',
    fontSize: 15,
    fontWeight: '600',
  },
  selectedText: {
    color: '#06665F',
  },
});
