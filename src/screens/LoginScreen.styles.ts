import { StyleSheet } from 'react-native';
import { colors } from '../theme/colors';

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    shadowColor: '#102A43',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  brandCard: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 8,
    borderRadius: 12,
    backgroundColor: colors.navy,
  },
  brand: {
    width: '100%',
    maxWidth: 320,
    height: 100,
  },
  title: {
    marginTop: 16,
    color: '#172B4D',
    fontSize: 28,
    fontWeight: '700',
  },
  subtitle: {
    marginTop: 8,
    marginBottom: 24,
    color: '#52606D',
    fontSize: 16,
  },
  label: {
    marginBottom: 8,
    color: '#243B53',
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    minHeight: 48,
    marginBottom: 18,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#BCCCDC',
    borderRadius: 8,
    color: colors.text,
    fontSize: 16,
  },
  error: {
    marginBottom: 16,
    color: '#B42318',
    fontSize: 14,
  },
  button: {
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
    borderRadius: 8,
  },
  buttonDimmed: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});

export default styles;
