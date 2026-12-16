import { Panel } from '@/components/Panel';
import { listComponentDefinitions } from '@/engine';
import { templates } from '@/model';
import { useChipStore } from '@/store';
import { PaletteItem } from './PaletteItem';
import { TemplateItem } from './TemplateItem';
import { ChipItem } from './ChipItem';

export function Palette() {
  const ioComponents = listComponentDefinitions('io');
  const gateComponents = listComponentDefinitions('gate');
  const combinationalComponents = listComponentDefinitions('combinational');
  const sequentialComponents = listComponentDefinitions('sequential');
  const chips = useChipStore((state) => state.chips);
  useChipStore((state) => state.version);

  return (
    <Panel title="Components">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <h3 className="text-xs font-semibold text-text-muted px-1">Input / Output</h3>
          <div className="flex flex-col gap-1">
            {ioComponents.map((def) => (
              <PaletteItem key={def.type} definition={def} />
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <h3 className="text-xs font-semibold text-text-muted px-1">Logic Gates</h3>
          <div className="flex flex-col gap-1">
            {gateComponents.map((def) => (
              <PaletteItem key={def.type} definition={def} />
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <h3 className="text-xs font-semibold text-text-muted px-1">Templates</h3>
          <p className="text-[11px] text-text-muted px-1 leading-snug">
            Built from gates. Drop one, then explore or edit it.
          </p>
          <div className="flex flex-col gap-1">
            {templates.map((tpl) => (
              <TemplateItem key={tpl.id} template={tpl} />
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <h3 className="text-xs font-semibold text-text-muted px-1">Combinational</h3>
          <div className="flex flex-col gap-1">
            {combinationalComponents.map((def) => (
              <PaletteItem key={def.type} definition={def} />
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <h3 className="text-xs font-semibold text-text-muted px-1">Sequential</h3>
          <div className="flex flex-col gap-1">
            {sequentialComponents.map((def) => (
              <PaletteItem key={def.type} definition={def} />
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <h3 className="text-xs font-semibold text-text-muted px-1">My chips</h3>
          {chips.length === 0 ? (
            <p className="text-[11px] text-text-muted px-1 leading-snug">
              No chips yet. Build a circuit, then press &apos;Save as chip&apos;.
            </p>
          ) : (
            <div className="flex flex-col gap-1">
              {chips.map((chip) => (
                <ChipItem key={chip.id} chip={chip} />
              ))}
            </div>
          )}
        </div>
      </div>
    </Panel>
  );
}
