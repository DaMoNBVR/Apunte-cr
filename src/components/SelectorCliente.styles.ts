import { StyleSheet } from 'react-native';
import { colors } from '../theme/colors';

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
  select: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#BCCCDC',
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
  },
  disabled: {
    opacity: 0.6,
  },
  selectedText: {
    color: '#102A43',
    fontSize: 16,
  },
  placeholder: {
    color: '#627D98',
    fontSize: 16,
  },
  balance: {
    marginTop: 6,
    color: '#52606D',
    fontSize: 14,
  },
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(16, 42, 67, 0.45)',
  },
  modal: {
    maxHeight: '85%',
    padding: 20,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    backgroundColor: '#FFFFFF',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    color: '#172B4D',
    fontSize: 20,
    fontWeight: '700',
  },
  close: {
    color: '#087E75',
    fontSize: 15,
    fontWeight: '600',
  },
  search: {
    minHeight: 44,
    marginBottom: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#BCCCDC',
    borderRadius: 8,
    color: colors.text,
  },
  customer: {
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#D9E2EC',
  },
  customerName: {
    color: '#243B53',
    fontSize: 16,
    fontWeight: '600',
  },
  customerBalance: {
    marginTop: 4,
    color: '#52606D',
    fontSize: 14,
  },
  empty: {
    paddingVertical: 24,
    color: '#52606D',
    textAlign: 'center',
  },
});

export default styles;
