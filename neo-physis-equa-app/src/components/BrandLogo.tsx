import { Image } from 'react-native';

interface BrandLogoProps {
  size?: number;
  accessibilityLabel?: string;
}

export default function BrandLogo({
  size = 72,
  accessibilityLabel = 'Logo de Agro Physis',
}: BrandLogoProps) {
  return (
    <Image
      source={require('../../assets/logo.png')}
      style={{ width: size, height: size, borderRadius: size / 5 }}
      resizeMode="contain"
      accessible
      accessibilityLabel={accessibilityLabel}
    />
  );
}
