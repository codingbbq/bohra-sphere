import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  TextInput,
  View,
} from 'react-native';
import * as Contacts from 'expo-contacts';
import {
  ArrowRight,
  Check,
  Search,
  UserPlus,
  Users,
  X,
} from 'lucide-react-native';
import {
  CommunityEventItem,
  EventGuestItem,
  ImportGuestInput,
  normalizePhoneNumber,
  RsvpStatus,
} from '@bohra-sphere/shared-types';
import { AppText } from '../components/ui/AppText';
import { Button } from '../components/ui/Button';
import { SectionLabel, StatusPill } from '../components/ui/Primitives';
import { ScreenHeader } from '../components/ui/ScreenHeader';
import { cn } from '../components/ui/cn';
import { hapticSelection } from '../services/haptics';
import { ICON_SIZE, TOKENS } from '../theme/tokens';

interface Props {
  event: CommunityEventItem;
  fromWizard?: boolean;
  onlyPendingInitial?: boolean;
  onBack: () => void;
  onSkipToDashboard: () => void;
  onImportGuests: (guests: ImportGuestInput[]) => Promise<CommunityEventItem>;
  onContinueToCompose: (
    updatedEvent: CommunityEventItem,
    selectedGuestIds: string[],
  ) => void;
}

interface PhoneContactOption {
  id: string;
  name: string;
  phone: string;
  phoneNormalized: string;
}

const SAMPLE_FALLBACK_CONTACTS: PhoneContactOption[] = [
  {
    id: 'sample-c-1',
    name: 'Taher Bhai',
    phone: '+91 98205 10101',
    phoneNormalized: '+919820510101',
  },
  {
    id: 'sample-c-2',
    name: 'Zainab Ben',
    phone: '+91 98205 20202',
    phoneNormalized: '+919820520202',
  },
  {
    id: 'sample-c-3',
    name: 'Mustafa Bhai',
    phone: '+91 98205 30303',
    phoneNormalized: '+919820530303',
  },
  {
    id: 'sample-c-4',
    name: 'Sakina Ben',
    phone: '+91 98205 40404',
    phoneNormalized: '+919820540404',
  },
];

interface SelectableRowProps {
  id: string;
  title: string;
  subtitle: string;
  badgeLabel?: string;
  selected: boolean;
  onToggle: (id: string) => void;
}

/**
 * 3-Data-Point Card Rule (GEMINI.md):
 * 1. Contact Name
 * 2. Phone Number (tabular-nums)
 * 3. Selection / Status indicator
 */
const SelectableContactRow = memo<SelectableRowProps>(function SelectableContactRow({
  id,
  title,
  subtitle,
  badgeLabel,
  selected,
  onToggle,
}) {
  return (
    <Pressable
      onPress={() => onToggle(id)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      className={cn(
        'flex-row items-center gap-3 rounded-xl border bg-surface p-4 active:bg-canvas',
        selected ? 'border-brand' : 'border-hairline',
      )}
    >
      <View
        className={cn(
          'h-6 w-6 items-center justify-center rounded-md border',
          selected ? 'border-brand bg-brand' : 'border-hairline bg-canvas',
        )}
      >
        {selected ? <Check size={14} color={TOKENS.white} /> : null}
      </View>

      <View className="flex-1 flex-col gap-0.5">
        <AppText weight="medium" className="text-base text-ink" numberOfLines={1}>
          {title}
        </AppText>
        <AppText numeric className="text-sm text-muted" numberOfLines={1}>
          {subtitle}
        </AppText>
      </View>

      {badgeLabel ? (
        <StatusPill
          label={badgeLabel}
          tone={badgeLabel === 'Yes' ? 'active' : 'neutral'}
        />
      ) : null}
    </Pressable>
  );
});

export const EventPickContactsScreen: React.FC<Props> = ({
  event,
  fromWizard = false,
  onlyPendingInitial = false,
  onBack,
  onSkipToDashboard,
  onImportGuests,
  onContinueToCompose,
}) => {
  const [manualName, setManualName] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [deviceContacts, setDeviceContacts] = useState<PhoneContactOption[]>([]);
  const [selectedDeviceIds, setSelectedDeviceIds] = useState<Set<string>>(new Set());
  const [selectedGuestIds, setSelectedGuestIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [saving, setSaving] = useState(false);
  const [noticeText, setNoticeText] = useState<string | null>(null);

  useEffect(() => {
    const initial = event.guests
      .filter((g) => (onlyPendingInitial ? g.rsvpStatus === RsvpStatus.PENDING : true))
      .map((g) => g.id);
    setSelectedGuestIds(new Set(initial));
  }, [event.guests, onlyPendingInitial]);

  const handleLoadPhoneContacts = useCallback(async () => {
    hapticSelection();
    setLoadingContacts(true);
    setNoticeText(null);
    try {
      if (Platform.OS === 'web') {
        setDeviceContacts(SAMPLE_FALLBACK_CONTACTS);
        setSelectedDeviceIds(new Set(SAMPLE_FALLBACK_CONTACTS.map((c) => c.id)));
        setNoticeText(
          'Loaded sample contacts for Web preview. On iOS and Android, your device address book loads here.',
        );
        return;
      }

      const { status } = await Contacts.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Contacts Permission Required',
          'Grant Contacts permission to pick recipients from your phonebook, or add guests manually.',
        );
        return;
      }

      const { data } = await Contacts.getContactsAsync({
        fields: [Contacts.Fields.Name, Contacts.Fields.PhoneNumbers],
      });

      const seenNorm = new Set<string>();
      const parsed: PhoneContactOption[] = [];

      for (const c of data) {
        const rawPhone = c.phoneNumbers?.[0]?.number;
        const norm = normalizePhoneNumber(rawPhone);
        const displayName = c.name?.trim();
        if (!displayName || !rawPhone || !norm || seenNorm.has(norm)) continue;
        seenNorm.add(norm);
        parsed.push({
          id: c.id || norm,
          name: displayName,
          phone: rawPhone,
          phoneNormalized: norm,
        });
      }

      if (parsed.length === 0) {
        setDeviceContacts(SAMPLE_FALLBACK_CONTACTS);
        setNoticeText(
          'Address book is empty on this simulator. Loaded sample contacts so you can test selection.',
        );
      } else {
        parsed.sort((a, b) => a.name.localeCompare(b.name));
        setDeviceContacts(parsed);
      }
    } catch {
      setDeviceContacts(SAMPLE_FALLBACK_CONTACTS);
      setNoticeText('Loaded sample contacts for simulator preview.');
    } finally {
      setLoadingContacts(false);
    }
  }, []);

  const filteredDeviceContacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return deviceContacts;
    return deviceContacts.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.phoneNormalized.includes(q),
    );
  }, [deviceContacts, searchQuery]);

  const filteredEventGuests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return event.guests;
    return event.guests.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        (g.phoneRaw ?? '').toLowerCase().includes(q),
    );
  }, [event.guests, searchQuery]);

  const toggleDeviceContact = useCallback((id: string) => {
    hapticSelection();
    setSelectedDeviceIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleExistingGuest = useCallback((id: string) => {
    hapticSelection();
    setSelectedGuestIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleAddManualGuest = async () => {
    if (!manualName.trim()) return;
    hapticSelection();
    setSaving(true);
    try {
      const updated = await onImportGuests([
        { name: manualName.trim(), phone: manualPhone.trim() || undefined },
      ]);
      setSelectedGuestIds(new Set(updated.guests.map((g) => g.id)));
      setManualName('');
      setManualPhone('');
    } finally {
      setSaving(false);
    }
  };

  const showingDeviceBook = deviceContacts.length > 0;
  const totalSelectedCount = showingDeviceBook
    ? selectedDeviceIds.size + selectedGuestIds.size
    : selectedGuestIds.size;

  const handleToggleSelectAll = () => {
    hapticSelection();
    if (showingDeviceBook) {
      if (selectedDeviceIds.size === filteredDeviceContacts.length) {
        setSelectedDeviceIds(new Set());
      } else {
        setSelectedDeviceIds(new Set(filteredDeviceContacts.map((c) => c.id)));
      }
    } else if (selectedGuestIds.size === filteredEventGuests.length) {
      setSelectedGuestIds(new Set());
    } else {
      setSelectedGuestIds(new Set(filteredEventGuests.map((g) => g.id)));
    }
  };

  const handleContinue = async () => {
    hapticSelection();
    setSaving(true);
    try {
      let latestEvent = event;
      let targetIds = Array.from(selectedGuestIds);

      if (selectedDeviceIds.size > 0) {
        const pickedContacts = deviceContacts.filter((c) =>
          selectedDeviceIds.has(c.id),
        );
        const pickedNorms = new Set(pickedContacts.map((c) => c.phoneNormalized));
        const toImport: ImportGuestInput[] = pickedContacts.map((c) => ({
          name: c.name,
          phone: c.phone,
        }));
        latestEvent = await onImportGuests(toImport);

        const newlyImportedIds = latestEvent.guests
          .filter((g) => g.phoneNormalized && pickedNorms.has(g.phoneNormalized))
          .map((g) => g.id);
        targetIds = Array.from(new Set([...targetIds, ...newlyImportedIds]));
      }

      onContinueToCompose(latestEvent, targetIds);
    } finally {
      setSaving(false);
    }
  };

  const HeaderControls = (
    <View className="flex-col gap-4">
      {noticeText ? (
        <View className="rounded-xl border border-hairline bg-surface p-4">
          <AppText className="text-sm text-muted">{noticeText}</AppText>
        </View>
      ) : null}

      {/* Manual Guest Entry Card */}
      <View className="flex-col gap-3 rounded-xl border border-hairline bg-surface p-4">
        <SectionLabel>Add Guest Manually</SectionLabel>
        <View className="flex-col gap-2.5">
          <View className="flex-row gap-2.5">
            <TextInput
              value={manualName}
              onChangeText={setManualName}
              placeholder="Guest name"
              placeholderTextColor={TOKENS.placeholder}
              className="min-h-touch flex-1 rounded-lg border border-hairline bg-canvas px-3.5 font-inter text-sm text-ink"
            />
            <TextInput
              value={manualPhone}
              onChangeText={setManualPhone}
              placeholder="+91 98200..."
              placeholderTextColor={TOKENS.placeholder}
              keyboardType="phone-pad"
              className="min-h-touch flex-1 rounded-lg border border-hairline bg-canvas px-3.5 font-inter text-sm text-ink"
            />
          </View>
          <Button
            label="Add to Guest List"
            variant="secondary"
            icon={UserPlus}
            disabled={!manualName.trim() || saving}
            onPress={() => void handleAddManualGuest()}
          />
        </View>
      </View>

      {/* Phonebook Import & Search Controls */}
      <View className="flex-col gap-3">
        <View className="flex-row items-center gap-2.5">
          <Button
            label={
              showingDeviceBook
                ? 'Reload Phone Contacts'
                : 'Import Phone Contacts'
            }
            variant="secondary"
            icon={Users}
            loading={loadingContacts}
            onPress={() => void handleLoadPhoneContacts()}
            className="flex-1"
          />
          {(showingDeviceBook
            ? filteredDeviceContacts.length > 0
            : filteredEventGuests.length > 0) ? (
            <Button
              label="Select All"
              variant="ghost"
              onPress={handleToggleSelectAll}
            />
          ) : null}
        </View>

        <View className="min-h-touch flex-row items-center gap-2.5 rounded-lg border border-hairline bg-surface px-3.5">
          <Search size={ICON_SIZE} color={TOKENS.muted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search contacts by name or phone..."
            placeholderTextColor={TOKENS.placeholder}
            className="flex-1 py-2 font-inter text-sm text-ink"
          />
          {searchQuery.length > 0 ? (
            <Pressable
              onPress={() => setSearchQuery('')}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              className="h-touch w-touch items-center justify-center"
            >
              <X size={ICON_SIZE} color={TOKENS.muted} />
            </Pressable>
          ) : null}
        </View>

        <SectionLabel>
          {showingDeviceBook
            ? `Phone Contacts (${filteredDeviceContacts.length})`
            : `Event Guest List (${filteredEventGuests.length})`}
        </SectionLabel>
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 flex-col bg-canvas"
    >
      <ScreenHeader
        title="Select Contacts"
        subtitle={fromWizard ? 'Step 2 of 3 · Recipients' : event.title}
        onBack={onBack}
        right={
          fromWizard ? (
            <Button
              label="Skip for now"
              variant="ghost"
              onPress={onSkipToDashboard}
            />
          ) : null
        }
      />

      {showingDeviceBook ? (
        <FlatList<PhoneContactOption>
          data={filteredDeviceContacts}
          keyExtractor={(item: PhoneContactOption) => item.id}
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="px-5 pt-4 pb-10 gap-3"
          ListHeaderComponent={HeaderControls}
          renderItem={({ item }: { item: PhoneContactOption }) => (
            <SelectableContactRow
              id={item.id}
              title={item.name}
              subtitle={item.phone}
              selected={selectedDeviceIds.has(item.id)}
              onToggle={toggleDeviceContact}
            />
          )}
        />
      ) : (
        <FlatList<EventGuestItem>
          data={filteredEventGuests}
          keyExtractor={(item: EventGuestItem) => item.id}
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="px-5 pt-4 pb-10 gap-3"
          ListHeaderComponent={HeaderControls}
          ListEmptyComponent={
            <View className="flex-col items-center gap-2 rounded-xl border border-hairline bg-surface p-6">
              <Users size={ICON_SIZE} color={TOKENS.muted} />
              <AppText weight="medium" className="text-base text-ink">
                No contacts added yet
              </AppText>
              <AppText className="text-center text-sm text-muted">
                Import contacts from your phonebook above, add a guest manually, or
                continue to share an open RSVP link.
              </AppText>
            </View>
          }
          renderItem={({ item }: { item: EventGuestItem }) => (
            <SelectableContactRow
              id={item.id}
              title={item.name}
              subtitle={item.phoneRaw || 'No phone number'}
              badgeLabel={
                item.rsvpStatus === RsvpStatus.YES
                  ? 'Yes'
                  : item.rsvpStatus === RsvpStatus.NO
                    ? 'No'
                    : 'Pending'
              }
              selected={selectedGuestIds.has(item.id)}
              onToggle={toggleExistingGuest}
            />
          )}
        />
      )}

      {/* Sticky Footer */}
      <View className="flex-row gap-3 border-t border-hairline bg-surface px-5 py-3">
        <Button
          label={
            totalSelectedCount > 0
              ? `Next: Compose Message (${totalSelectedCount})`
              : 'Next: Compose Shareable Message'
          }
          variant="primary"
          icon={ArrowRight}
          loading={saving}
          onPress={() => void handleContinue()}
          className="flex-1"
        />
      </View>
    </KeyboardAvoidingView>
  );
};
