import { Panel } from '@/components/Panel';
import { chipTypeOf, listComponentDefinitions } from '@/engine';
import { formatTemplatePart } from '@/lib/touchEdit';
import { useIsPhoneLayout } from '@/lib/useIsPhoneLayout';
import { templates } from '@/model';
import { useChipStore } from '@/store';
import { useUiStore } from '@/store/uiStore';
import { PaletteItem } from './PaletteItem';
import { TemplateItem } from './TemplateItem';
import { ChipItem } from './ChipItem';

export function Palette() {
  const isPhone = useIsPhoneLayout();
  const armedPart = useUiStore((state) => state.armedPart);
  const toggleArmedPart = useUiStore((state) => state.toggleArmedPart);

  const ioComponents = listComponentDefinitions('io');
  const gateComponents = listComponentDefinitions('gate');
  const combinationalComponents = listComponentDefinitions('combinational');
  const sequentialComponents = listComponentDefinitions('sequential');
  const chips = useChipStore((state) => state.chips);
  useChipStore((state) => state.version);

  const handleTap = isPhone ? toggleArmedPart : undefined;

  return (
    <Panel title="Components">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <h3 className="text-xs font-semibold text-text-muted px-1">Input / Output</h3>
          <div className="flex flex-col gap-1">
            {ioComponents.map((def) => (
              <PaletteItem
                key={def.type}
                definition={def}
                isPhone={isPhone}
                armed={isPhone && armedPart === def.type}
                onTap={handleTap}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <h3 className="text-xs font-semibold text-text-muted px-1">Logic Gates</h3>
          <div className="flex flex-col gap-1">
            {gateComponents.map((def) => (
              <PaletteItem
                key={def.type}
                definition={def}
                isPhone={isPhone}
                armed={isPhone && armedPart === def.type}
                onTap={handleTap}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <h3 className="text-xs font-semibold text-text-muted px-1">Templates</h3>
          <p className="text-[11px] text-text-muted px-1 leading-snug">
            {isPhone
              ? 'Built from gates. Tap one, then tap the canvas.'
              : 'Built from gates. Drop one, then explore or edit it.'}
          </p>
          <div className="flex flex-col gap-1">
            {templates.map((tpl) => (
              <TemplateItem
                key={tpl.id}
                template={tpl}
                isPhone={isPhone}
                armed={isPhone && armedPart === formatTemplatePart(tpl.id)}
                onTap={handleTap}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <h3 className="text-xs font-semibold text-text-muted px-1">Combinational</h3>
          <div className="flex flex-col gap-1">
            {combinationalComponents.map((def) => (
              <PaletteItem
                key={def.type}
                definition={def}
                isPhone={isPhone}
                armed={isPhone && armedPart === def.type}
                onTap={handleTap}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <h3 className="text-xs font-semibold text-text-muted px-1">Sequential</h3>
          <div className="flex flex-col gap-1">
            {sequentialComponents.map((def) => (
              <PaletteItem
                key={def.type}
                definition={def}
                isPhone={isPhone}
                armed={isPhone && armedPart === def.type}
                onTap={handleTap}
              />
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
                <ChipItem
                  key={chip.id}
                  chip={chip}
                  isPhone={isPhone}
                  armed={isPhone && armedPart === chipTypeOf(chip.id)}
                  onTap={handleTap}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </Panel>
  );
}
