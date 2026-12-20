import React from 'react';
import { Modal, Pressable, View } from 'react-native';
import { AppText } from './AppText';
import { cn } from './cn';

interface Props {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<Props> = ({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View className="flex-1 bg-ink/40 items-center justify-center px-6">
        <View className="w-full max-w-sm rounded-2xl bg-surface border border-hairline p-5 gap-3">
          <AppText className="text-lg font-inter-semibold text-ink">
            {title}
          </AppText>
          <AppText className="text-sm text-muted leading-relaxed">
            {message}
          </AppText>

          <View className="flex-row gap-3 pt-2">
            <Pressable
              onPress={onCancel}
              className="flex-1 min-h-touch rounded-xl bg-canvas border border-hairline items-center justify-center active:opacity-80"
            >
              <AppText className="text-sm font-inter-medium text-ink">
                {cancelLabel}
              </AppText>
            </Pressable>

            <Pressable
              onPress={onConfirm}
              className={cn(
                'flex-1 min-h-touch rounded-xl items-center justify-center active:opacity-85',
                destructive ? 'bg-red-600' : 'bg-brand',
              )}
            >
              <AppText className="text-sm font-inter-semibold text-white">
                {confirmLabel}
              </AppText>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};
