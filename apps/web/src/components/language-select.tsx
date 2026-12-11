import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AUTO_DETECT, type LanguageOption } from '@/lib/languages';

type LanguageSelectProps = {
  id: string;
  label: string;
  value: string;
  options: LanguageOption[];
  preferredCodes: string[];
  disabled?: boolean;
  allowAutoDetect?: boolean;
  onValueChange: (value: string) => void;
};

export function LanguageSelect({
  id,
  label,
  value,
  options,
  preferredCodes,
  disabled = false,
  allowAutoDetect = false,
  onValueChange,
}: LanguageSelectProps) {
  const preferredLanguages = options.filter((option) => preferredCodes.includes(option.code));

  const otherLanguages = options.filter((option) => !preferredCodes.includes(option.code));

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>

      <Select value={value} onValueChange={onValueChange} disabled={disabled}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>

        <SelectContent>
          {allowAutoDetect && (
            <>
              <SelectItem value={AUTO_DETECT} className="font-medium">
                Detect automatically
              </SelectItem>

              {options.length > 0 && <SelectSeparator />}
            </>
          )}

          {preferredLanguages.length > 0 && (
            <SelectGroup className="rounded-md bg-muted/50">
              <SelectLabel className="font-medium">Preferred languages</SelectLabel>

              {preferredLanguages.map((option) => (
                <SelectItem key={option.code} value={option.code} className="font-medium">
                  {option.label}
                </SelectItem>
              ))}
            </SelectGroup>
          )}

          {preferredLanguages.length > 0 && otherLanguages.length > 0 && <SelectSeparator />}

          {otherLanguages.length > 0 && (
            <SelectGroup>
              <SelectLabel>Other languages</SelectLabel>

              {otherLanguages.map((option) => (
                <SelectItem key={option.code} value={option.code}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectGroup>
          )}
        </SelectContent>
      </Select>
    </div>
  );
}
