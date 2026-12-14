import type { ReactNode } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';
import type { Settings as SettingsData } from './model';
import { ACCENTS, DARK_THEMES, LIGHT_THEMES, type Accent, type Palette } from './themes';
import { useTheme } from './theme';
import { Choice, isWeb } from './ui';

// Settings are grouped into sections. Add new ones as more <Section>s below.

function Section({ title, children }: { title: string; children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ marginBottom: 28 }}>
      <Text role="heading" style={{ fontSize: 17, fontWeight: '700', color: t.text, marginBottom: 12 }}>{title}</Text>
      <View style={{ gap: 18 }}>{children}</View>
    </View>
  );
}

function Setting({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ gap: 8 }}>
      <View>
        <Text style={{ fontSize: 14, color: t.text, fontWeight: '600' }}>{label}</Text>
        {!!hint && <Text style={{ fontSize: 13, color: t.muted }}>{hint}</Text>}
      </View>
      {children}
    </View>
  );
}

/** An on/off setting: label and hint on the left, switch on the right. */
function Toggle({ label, hint, value, onChange }: { label: string; hint: string; value: boolean; onChange: (v: boolean) => void }) {
  const t = useTheme();
  return (
    <Pressable onPress={() => onChange(!value)} style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 14, color: t.text, fontWeight: '600' }}>{label}</Text>
        <Text style={{ fontSize: 13, color: t.muted }}>{hint}</Text>
      </View>
      <Switch
        aria-label={label} value={value} onValueChange={onChange}
        trackColor={{ false: t.muted, true: t.accent }} thumbColor="#ffffff"
        {...(isWeb ? { activeThumbColor: '#ffffff' } : {})}
      />
    </Pressable>
  );
}

/** A small picture of a theme: sidebar, calendar and a chore, in that theme's colors. */
function ThemeSwatch({ p, accent, on, onPress }: { p: Palette; accent: Accent; on: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable role="radio" aria-checked={on} aria-label={`${p.name} theme`} onPress={onPress} style={{ width: 112, gap: 6 }}>
      <View style={{
        height: 70, borderRadius: 10, overflow: 'hidden', flexDirection: 'row', backgroundColor: p.bg,
        borderWidth: on ? 2 : 1, borderColor: on ? t.text : t.line, padding: on ? 0 : 1,
      }}>
        <View style={{ width: 30, backgroundColor: p.side, borderRightWidth: 1, borderColor: p.line, padding: 6, gap: 4 }}>
          <View style={{ height: 4, borderRadius: 2, backgroundColor: p.muted }} />
          <View style={{ height: 4, width: 12, borderRadius: 2, backgroundColor: p.muted }} />
        </View>
        <View style={{ flex: 1, padding: 6, gap: 5 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ height: 5, width: 30, borderRadius: 3, backgroundColor: p.text }} />
            <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: accent.color }} />
          </View>
          <View style={{ flex: 1, borderTopWidth: 1, borderColor: p.line, flexDirection: 'row' }}>
            <View style={{ flex: 1, backgroundColor: p.off, borderRightWidth: 1, borderColor: p.line }} />
            <View style={{ flex: 2, padding: 3 }}>
              <View style={{ height: 6, borderRadius: 2, backgroundColor: '#2e8b5744' }} />
            </View>
          </View>
        </View>
      </View>
      <Text style={{ fontSize: 13, color: t.text, textAlign: 'center', fontWeight: on ? '600' : '400' }}>{p.name}</Text>
    </Pressable>
  );
}

function ThemePicker({ label, themes, value, accent, onChange }: {
  label: string; themes: Record<string, Palette>; value: string; accent: Accent; onChange: (id: string) => void;
}) {
  return (
    <View role="radiogroup" aria-label={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {Object.entries(themes).map(([id, p]) => (
        <ThemeSwatch key={id} p={p} accent={accent} on={id === value} onPress={() => onChange(id)} />
      ))}
    </View>
  );
}

function AccentPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const t = useTheme();
  return (
    <View role="radiogroup" aria-label="Accent color" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
      {Object.entries(ACCENTS).map(([id, a]) => {
        const on = id === value;
        return (
          <Pressable key={id} role="radio" aria-checked={on} aria-label={`${a.name} accent`} onPress={() => onChange(id)} style={{ alignItems: 'center', gap: 6, width: 52 }}>
            <View style={{ width: 40, height: 40, borderRadius: 20, padding: 3, borderWidth: 2, borderColor: on ? t.text : 'transparent' }}>
              <View style={{ flex: 1, borderRadius: 17, backgroundColor: a.color, alignItems: 'center', justifyContent: 'center' }}>
                {on && <Text style={{ color: a.onColor, fontWeight: '700', fontSize: 14 }}>✓</Text>}
              </View>
            </View>
            <Text style={{ fontSize: 12, color: t.text }}>{a.name}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Settings({ settings, onChange }: { settings: SettingsData; onChange: (change: Partial<SettingsData>) => void }) {
  const t = useTheme();
  const accent = ACCENTS[settings.accent as keyof typeof ACCENTS] ?? ACCENTS.red;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ padding: isWeb ? 24 : 16, maxWidth: 760 }}>
      <Section title="Appearance">
        <Setting label="Mode" hint="System follows your Windows light or dark setting.">
          <Choice
            label="Mode" value={settings.appearance} onChange={appearance => onChange({ appearance })}
            options={[['system', 'System'], ['light', 'Light'], ['dark', 'Dark']]}
          />
        </Setting>
        <Setting label="Light mode theme">
          <ThemePicker label="Light mode theme" themes={LIGHT_THEMES} value={settings.lightTheme} accent={accent} onChange={lightTheme => onChange({ lightTheme })} />
        </Setting>
        <Setting label="Dark mode theme">
          <ThemePicker label="Dark mode theme" themes={DARK_THEMES} value={settings.darkTheme} accent={accent} onChange={darkTheme => onChange({ darkTheme })} />
        </Setting>
        <Setting label="Accent color" hint="Used for buttons and today's date.">
          <AccentPicker value={settings.accent} onChange={id => onChange({ accent: id })} />
        </Setting>
      </Section>
      <Section title="Chores">
        <Toggle
          label="Chore times"
          hint="Turn off to log chores by date only. The Time field and times on chores are hidden. Times already set are kept and come back if you turn this on again."
          value={settings.showTimes} onChange={showTimes => onChange({ showTimes })}
        />
      </Section>
    </ScrollView>
  );
}
