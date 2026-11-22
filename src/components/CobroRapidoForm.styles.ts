import { StyleSheet } from 'react-native';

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
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  title: {
    color: '#172B4D',
    fontSize: 26,
    fontWeight: '700',
  },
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
    minHeight: 54,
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
    minHeight: 52,
    color: '#102A43',
    fontSize: 20,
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
    minHeight: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
    borderRadius: 8,
    backgroundColor: '#087E75',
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
