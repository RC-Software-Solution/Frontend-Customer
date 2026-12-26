import React, { useEffect, useState } from 'react';
import { View, Modal } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Field } from '@/components/ui/Field';
import { AppButton } from '@/components/ui/AppButton';
import { radius, space } from '@/theme';
import { makeStyles } from '@/theme/ThemeProvider';

interface ModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  requireText?: string;
}

const CancelModal: React.FC<ModalProps> = ({
  visible,
  onClose,
  onConfirm,
  title = "Cancel Order",
  message = "Are you sure you want to cancel this order?",
  confirmText = "Yes",
  cancelText = "No",
  requireText,
}) => {
  const styles = useStyles();
  const [typed, setTyped] = useState('');
  // Start empty every time the dialog opens or closes, so a stale answer never carries over.
  useEffect(() => { setTyped(''); }, [visible]);
  const canConfirm = !requireText || typed.trim() === requireText;

  return (
    <Modal animationType="fade" transparent={true} visible={visible} onRequestClose={onClose}>
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <AppText variant="cardLabel" weight="bold" style={styles.modalTitle}>{title}</AppText>
          <AppText variant="body" tone="muted" style={styles.modalText}>{message}</AppText>

          {requireText ? (
            <View style={styles.requireBox}>
              <AppText variant="caption" tone="muted" weight="semibold" style={styles.requireCaption}>Type {requireText} to confirm</AppText>
              <Field
                value={typed}
                onChangeText={setTyped}
                autoCapitalize="characters"
                autoCorrect={false}
                accessibilityLabel={`Type ${requireText} to confirm`}
              />
            </View>
          ) : null}

          <View style={styles.buttonContainer}>
            <AppButton title={cancelText} variant="outline" onPress={onClose} style={styles.button} />
            <AppButton title={confirmText} variant="dangerOutline" onPress={onConfirm} disabled={!canConfirm} style={styles.button} />
          </View>
        </View>
      </View>
    </Modal>
  );
};

const useStyles = makeStyles(({ color }) => ({
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: color.scrim,
  },
  modalContent: {
    width: '88%',
    maxWidth: 420,
    backgroundColor: color.surface,
    padding: space.lg,
    borderRadius: radius.card,
    alignItems: 'center',
  },
  modalTitle: {
    marginBottom: space.sm,
  },
  modalText: {
    marginBottom: space.lg,
    textAlign: 'center',
  },
  requireBox: {
    width: '100%',
  },
  requireCaption: {
    marginBottom: space.xs,
  },
  buttonContainer: { flexDirection: 'row', gap: space.sm, width: '100%' },
  button: { flex: 1, paddingHorizontal: space.sm },
}));

export default CancelModal;
