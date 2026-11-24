import { StyleSheet } from 'react-native';
import { colors } from '../theme/colors';

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    padding: 22,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.surface,
    shadowColor: '#102A43',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  title: {
    flex: 1,
    color: '#172B4D',
    fontSize: 26,
    fontWeight: '700',
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 28, height: 28, borderRadius: 6 },
  subtitle: {
    marginTop: 6,
    marginBottom: 24,
    color: '#52606D',
    fontSize: 15,
  },
  label: {
    marginBottom: 8,
    color: '#243B53',
    fontSize: 15,
    fontWeight: '600',
  },
  amountInput: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 62,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#BCCCDC',
    borderRadius: 8,
  },
  currency: {
    marginRight: 8,
    color: '#334E68',
    fontSize: 19,
    fontWeight: '600',
  },
  input: {
    flex: 1,
    minHeight: 60,
    color: colors.text,
    fontSize: 24,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  amountPreview: {
    marginTop: 6,
    marginBottom: 16,
    color: '#52606D',
    fontSize: 14,
  },
  loader: {
    marginBottom: 20,
  },
  loadError: {
    marginBottom: 18,
  },
  retry: {
    marginTop: 6,
    color: '#087E75',
    fontSize: 15,
    fontWeight: '700',
  },
  error: {
    marginBottom: 14,
    color: '#B42318',
    fontSize: 14,
  },
  success: {
    marginBottom: 14,
    color: '#067647',
    fontSize: 14,
  },
  button: {
    marginTop: 6,
    borderRadius: 8,
    overflow: 'hidden',
  },
  buttonGradient: {
    minHeight: 50,
    justifyContent: 'center',
    alignItems: 'center',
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
