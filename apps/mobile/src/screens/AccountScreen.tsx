import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import {
  Award,
  CheckSquare,
  ChevronRight,
  LogOut,
  RefreshCw,
  Repeat,
  ShieldCheck,
} from 'lucide-react-native';
import { AdminUserProfile } from '@bohra-sphere/shared-types';
import { AppText } from '../components/ui/AppText';
import { Button } from '../components/ui/Button';
import { FormField, SectionLabel, StatusPill } from '../components/ui/Primitives';
import { ScreenHeader } from '../components/ui/ScreenHeader';
import { hapticSelection } from '../services/haptics';
import { ICON_SIZE, TOKENS } from '../theme/tokens';

interface Props {
  noorPoints: number;
  streakDays: number;
  uniqueMazarsVisited: number;
  totalMazars: number;
  totalZiyaratVisits: number;
  showZiyaratLink: boolean;
  showHabitsLink: boolean;
  showTasbeehLink: boolean;
  adminProfile: AdminUserProfile | null;
  adminEmailInput: string;
  adminPasswordInput: string;
  adminAuthLoading: boolean;
  adminAuthMessage: string | null;
  onChangeAdminEmail: (val: string) => void;
  onChangeAdminPassword: (val: string) => void;
  onAdminSignIn: () => Promise<void>;
  onAdminSignOut: () => Promise<void>;
  onSyncAdminConfigs: () => Promise<void>;
  onOpenZiyarat: () => void;
  onOpenHabits: () => void;
  onOpenTasbeeh: () => void;
  onBack: () => void;
}

export const AccountScreen: React.FC<Props> = ({
  noorPoints,
  streakDays,
  uniqueMazarsVisited,
  totalMazars,
  totalZiyaratVisits,
  showZiyaratLink,
  showHabitsLink,
  showTasbeehLink,
  adminProfile,
  adminEmailInput,
  adminPasswordInput,
  adminAuthLoading,
  adminAuthMessage,
  onChangeAdminEmail,
  onChangeAdminPassword,
  onAdminSignIn,
  onAdminSignOut,
  onSyncAdminConfigs,
  onOpenZiyarat,
  onOpenHabits,
  onOpenTasbeeh,
  onBack,
}) => {
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 flex-col bg-canvas"
    >
      <ScreenHeader
        title="My Account"
        subtitle="Profile, modules, and admin preview"
        onBack={onBack}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="px-5 py-4 pb-10 gap-4"
      >
        {/* Identity & Metrics Card */}
        <View className="flex-col gap-4 rounded-xl border border-hairline bg-surface p-5">
          <View className="flex-row items-center justify-between">
            <View className="flex-col gap-0.5">
              <AppText weight="semibold" className="text-lg tracking-tight text-ink">
                Idrish Bhai
              </AppText>
              <AppText className="text-sm text-muted">
                Saifee Mahal Jamaat · Mumbai
              </AppText>
            </View>
            <StatusPill label={`${noorPoints} NP`} tone="active" />
          </View>

          <View className="flex-row gap-3 border-t border-hairline pt-3">
            <View className="flex-1 flex-col gap-0.5">
              <AppText weight="semibold" numeric className="text-base text-ink">
                {noorPoints}
              </AppText>
              <AppText className="text-xs text-muted">Noor Points</AppText>
            </View>
            <View className="flex-1 flex-col gap-0.5">
              <AppText weight="semibold" numeric className="text-base text-ink">
                {streakDays}d
              </AppText>
              <AppText className="text-xs text-muted">Active Streak</AppText>
            </View>
            <View className="flex-1 flex-col gap-0.5">
              <AppText weight="semibold" numeric className="text-base text-ink">
                {uniqueMazarsVisited}/{totalMazars}
              </AppText>
              <AppText className="text-xs text-muted">Mazars</AppText>
            </View>
          </View>
        </View>

        {/* Quick Module Links (3-Data-Point Cards) */}
        <View className="flex-col gap-3">
          <SectionLabel>Personal Modules</SectionLabel>

          {showZiyaratLink ? (
            <Pressable
              onPress={() => {
                hapticSelection();
                onOpenZiyarat();
              }}
              className="flex-row items-center gap-3 rounded-xl border border-hairline bg-surface p-4 active:bg-canvas"
            >
              <Award size={ICON_SIZE} color={TOKENS.muted} />
              <View className="flex-1 flex-col gap-0.5">
                <AppText weight="medium" className="text-base text-ink">
                  Safar Passport
                </AppText>
                <AppText numeric className="text-sm text-muted">
                  {totalZiyaratVisits} total visits recorded
                </AppText>
              </View>
              <StatusPill
                label={`${uniqueMazarsVisited}/${totalMazars}`}
                tone="active"
              />
              <ChevronRight size={ICON_SIZE} color={TOKENS.muted} />
            </Pressable>
          ) : null}

          {showHabitsLink ? (
            <Pressable
              onPress={() => {
                hapticSelection();
                onOpenHabits();
              }}
              className="flex-row items-center gap-3 rounded-xl border border-hairline bg-surface p-4 active:bg-canvas"
            >
              <CheckSquare size={ICON_SIZE} color={TOKENS.muted} />
              <View className="flex-1 flex-col gap-0.5">
                <AppText weight="medium" className="text-base text-ink">
                  Daily Habits & Streaks
                </AppText>
                <AppText className="text-sm text-muted">
                  Amal, personal habits, and 6-month heatmaps
                </AppText>
              </View>
              <ChevronRight size={ICON_SIZE} color={TOKENS.muted} />
            </Pressable>
          ) : null}

          {showTasbeehLink ? (
            <Pressable
              onPress={() => {
                hapticSelection();
                onOpenTasbeeh();
              }}
              className="flex-row items-center gap-3 rounded-xl border border-hairline bg-surface p-4 active:bg-canvas"
            >
              <Repeat size={ICON_SIZE} color={TOKENS.muted} />
              <View className="flex-1 flex-col gap-0.5">
                <AppText weight="medium" className="text-base text-ink">
                  Tasbeeh Library
                </AppText>
                <AppText className="text-sm text-muted">
                  Curated occasion dhikr and counter presets
                </AppText>
              </View>
              <ChevronRight size={ICON_SIZE} color={TOKENS.muted} />
            </Pressable>
          ) : null}
        </View>

        {/* Admin Preview Mode */}
        <View className="flex-col gap-3 rounded-xl border border-hairline bg-surface p-5">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <ShieldCheck size={ICON_SIZE} color={TOKENS.muted} />
              <SectionLabel>Admin Preview Mode</SectionLabel>
            </View>
            {adminProfile ? (
              <StatusPill label={adminProfile.role} tone="active" />
            ) : null}
          </View>

          {adminProfile ? (
            <View className="flex-col gap-3">
              <View className="flex-col gap-0.5">
                <AppText weight="medium" className="text-base text-ink">
                  {adminProfile.displayName}
                </AppText>
                <AppText className="text-sm text-muted">
                  Signed in as {adminProfile.email}. Staged ADMIN_PREVIEW modules are
                  enabled on this device.
                </AppText>
              </View>

              <View className="flex-row gap-2.5">
                <Button
                  label="Sync Config"
                  variant="primary"
                  icon={RefreshCw}
                  onPress={() => void onSyncAdminConfigs()}
                  className="flex-1"
                />
                <Button
                  label="Sign Out"
                  variant="danger"
                  icon={LogOut}
                  onPress={() => void onAdminSignOut()}
                  className="flex-1"
                />
              </View>
            </View>
          ) : (
            <View className="flex-col gap-3">
              <AppText className="text-sm text-muted leading-relaxed">
                Sign in with your /admin credentials to preview staged feature flags on
                this device.
              </AppText>

              <FormField
                label="Admin Email"
                value={adminEmailInput}
                onChangeText={onChangeAdminEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                placeholder="admin@bohrasphere.com"
              />

              <FormField
                label="Password"
                value={adminPasswordInput}
                onChangeText={onChangeAdminPassword}
                secureTextEntry
                placeholder="Admin password"
              />

              <View className="flex-row gap-2.5">
                <Button
                  label="Unlock Preview"
                  variant="primary"
                  loading={adminAuthLoading}
                  onPress={() => void onAdminSignIn()}
                  className="flex-1"
                />
                <Button
                  label="Refresh Flags"
                  variant="secondary"
                  icon={RefreshCw}
                  onPress={() => void onSyncAdminConfigs()}
                  className="flex-1"
                />
              </View>
            </View>
          )}

          {adminAuthMessage ? (
            <View className="rounded-lg border border-hairline bg-canvas p-3">
              <AppText className="text-xs text-ink">{adminAuthMessage}</AppText>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};
