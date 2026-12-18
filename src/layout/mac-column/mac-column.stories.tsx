// Gallery card for MacColumn (new, 18 Dec 2026). Options follow the thing being added.
import { useMemo, useState, type CSSProperties } from 'react';
import { BinIcon, GlassCard, MacColumn, PlateIcon, SectionHeading, Segmented, type MacColumnSection } from '../../index';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };

export function MacColumnSection() {
  const [kind, setKind] = useState('bin');
  const [x, setX] = useState(2);
  const [y, setY] = useState(2);
  const [z, setZ] = useState(4);
  const [wall, setWall] = useState(1.2);
  const [magnets, setMagnets] = useState(true);
  const [lip, setLip] = useState(true);
  const [scoop, setScoop] = useState(false);
  const [item, setItem] = useState('bin-1');

  const sections: MacColumnSection[] = useMemo(() => {
    const size: MacColumnSection = {
      id: 'size',
      title: 'Size',
      fields: [
        { kind: 'handle', id: 'x', label: 'X units', axis: 'x', value: x, min: 1, max: 8, unit: 'u' },
        { kind: 'handle', id: 'y', label: 'Y units', axis: 'y', value: y, min: 1, max: 8, unit: 'u' },
        { kind: 'slider', id: 'z', label: kind === 'plate' ? 'Thickness' : 'Z units', value: z, min: 1, max: 12, unit: 'u' },
        { kind: 'readout', id: 'mm', label: 'Measurements', value: `${x * 42} × ${y * 42} × ${z * 7} mm` },
      ],
    };
    const general: MacColumnSection = kind === 'plate'
      ? { id: 'general', title: 'General', fields: [{ kind: 'slider', id: 'wall', label: 'Wall thickness', value: wall, min: 0.6, max: 3, step: 0.1, unit: 'mm' }] }
      : {
        id: 'general',
        title: 'General',
        fields: [
          { kind: 'toggle', id: 'magnets', label: 'Magnets', checked: magnets },
          { kind: 'toggle', id: 'lip', label: 'Lip', checked: lip },
          { kind: 'toggle', id: 'scoop', label: 'Scoop', checked: scoop },
          { kind: 'slider', id: 'wall', label: 'Wall thickness', value: wall, min: 0.6, max: 3, step: 0.1, unit: 'mm' },
        ],
      };
    return [size, general];
  }, [kind, x, y, z, wall, magnets, lip, scoop]);

  const onField = (id: string, value: number | string | boolean) => {
    if (id === 'x') setX(Number(value));
    else if (id === 'y') setY(Number(value));
    else if (id === 'z') setZ(Number(value));
    else if (id === 'wall') setWall(Number(value));
    else if (id === 'magnets') setMagnets(Boolean(value));
    else if (id === 'lip') setLip(Boolean(value));
    else if (id === 'scoop') setScoop(Boolean(value));
  };

  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="MacColumn" meta="left inspector: options follow the thing being added; ColumnSlider and ControlHandle" />
      <div style={{ display: 'flex', gap: 20, alignItems: 'start', flexWrap: 'wrap' }}>
        <div style={{ display: 'grid', gap: 12 }}>
          <Segmented label="Thing being added" value={kind} options={[{ value: 'bin', label: 'Bin' }, { value: 'plate', label: 'Plate' }]} onChange={setKind} showLabel />
          <MacColumn
            label="Inspector"
            title={kind === 'plate' ? 'Plate' : 'Bin'}
            meta="Grid unit 42 mm"
            sections={sections}
            items={[
              { id: 'bin-1', label: 'Bin 2×2', icon: <BinIcon size={14} /> },
              { id: 'plate-1', label: 'Plate 3×2', icon: <PlateIcon size={14} /> },
            ]}
            selectedItem={item}
            onFieldChange={onField}
            onSelectItem={setItem}
          />
        </div>
      </div>
    </GlassCard>
  );
}
