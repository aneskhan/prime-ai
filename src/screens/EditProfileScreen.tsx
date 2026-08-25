import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Text } from '../components/Text';
import { SegmentedControl } from '../components/SegmentedControl';
import { ScreenHeader } from '../components/ScreenHeader';
import { useTheme } from '../theme/ThemeProvider';
import { useI18n } from '../i18n';
import { isSaneHeight, useProfile } from '../features/profile/ProfileProvider';
import type { Sex } from '../features/analysis/types';
import type { RootStackParamList } from '../navigation/types';

export function EditProfileScreen() {
  const theme = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { profile, update } = useProfile();

  const [name, setName] = useState(profile.name);
  const [sex, setSex] = useState<Sex>(profile.sex);
  const [height, setHeight] = useState(profile.heightCm ? String(profile.heightCm) : '');
  const [weight, setWeight] = useState(profile.weightKg ? String(profile.weightKg) : '');
  const [birthYear, setBirthYear] = useState(profile.birthYear ? String(profile.birthYear) : '');

  const parsedHeight = Number(height.replace(',', '.'));
  const heightValid = isSaneHeight(parsedHeight);

  const save = async () => {
    await update({
      name: name.trim(),
      sex,
      heightCm: heightValid ? parsedHeight : null,
      weightKg: weight ? Number(weight.replace(',', '.')) || null : null,
      birthYear: birthYear ? Number(birthYear) || null : null,
      onboardingCompleted: true,
    });
    // Reached from the profile tab there is somewhere to go back to; reached
    // from onboarding this is the first screen, so the app starts here.
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.replace('Tabs', { screen: 'Home' });
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScreenHeader title={t.profile.personal} />

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: theme.spacing.lg,
          paddingBottom: insets.bottom + theme.spacing.huge,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <Card style={{ marginTop: theme.spacing.md }}>
          <Field label={t.profile.name}>
            <Input value={name} onChangeText={setName} autoCapitalize="words" returnKeyType="next" />
          </Field>

          <Field label={t.profile.sex}>
            <SegmentedControl
              scrollable={false}
              options={[
                { key: 'male', label: t.profile.male },
                { key: 'female', label: t.profile.female },
              ]}
              selected={sex}
              onSelect={setSex}
            />
          </Field>

          <Field label={t.profile.height} hint={t.profile.heightHint} error={height !== '' && !heightValid}>
            <Input
              value={height}
              onChangeText={setHeight}
              keyboardType="number-pad"
              maxLength={3}
              placeholder="180"
            />
          </Field>

          <Field label={t.profile.weightOptional}>
            <Input value={weight} onChangeText={setWeight} keyboardType="decimal-pad" maxLength={5} />
          </Field>

          <Field label={t.profile.birthYear}>
            <Input
              value={birthYear}
              onChangeText={setBirthYear}
              keyboardType="number-pad"
              maxLength={4}
              placeholder="1998"
            />
          </Field>
        </Card>

        <Button
          label={t.common.save}
          onPress={save}
          disabled={!heightValid}
          style={{ marginTop: theme.spacing.xl }}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: boolean;
  children: React.ReactNode;
}) {
  const theme = useTheme();
  return (
    <View style={{ marginTop: theme.spacing.md }}>
      <Text variant="caption" tone={error ? 'danger' : 'secondary'}>
        {label}
      </Text>
      <View style={{ marginTop: theme.spacing.xs }}>{children}</View>
      {hint ? (
        <Text variant="caption" tone="tertiary" style={{ marginTop: theme.spacing.xs }}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

function Input(props: React.ComponentProps<typeof TextInput>) {
  const theme = useTheme();
  return (
    <TextInput
      placeholderTextColor={theme.colors.textTertiary}
      {...props}
      style={[
        styles.input,
        {
          backgroundColor: theme.colors.surfaceSunken,
          borderColor: theme.colors.border,
          borderRadius: theme.radii.sm,
          color: theme.colors.text,
        },
        props.style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    height: 46,
    paddingHorizontal: 14,
    fontSize: 15,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
