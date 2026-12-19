/// <reference types="npm:@types/react@18.3.1" />

import * as React from 'npm:react@18.3.1'

import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Preview,
  Text,
} from 'npm:@react-email/components@0.0.22'

interface RecoveryEmailProps {
  siteName: string
  confirmationUrl: string
}

export const RecoveryEmail = ({
  siteName,
  confirmationUrl,
}: RecoveryEmailProps) => (
  <Html lang="ru" dir="ltr">
    <Head>
      <style>{darkModeCss}</style>
    </Head>
    <Preview>Восстановление пароля для {siteName}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Img src="https://cognitionx.cloud/favicon.png" width="40" height="40" alt="CognitionX" style={{ marginBottom: '20px' }} />
        <Heading style={h1}>Восстановите пароль</Heading>
        <Text style={text}>
          Мы получили запрос на восстановление пароля для {siteName}. Нажмите кнопку ниже, чтобы выбрать новый пароль.
        </Text>
        <Button className="dm-btn" style={button} href={confirmationUrl}>
          Изменить пароль
        </Button>
        <Text style={footer}>
          Если вы не запрашивали восстановление, проигнорируйте это письмо. Ваш пароль не изменится.
        </Text>
      </Container>
    </Body>
  </Html>
)

export default RecoveryEmail

const main = { backgroundColor: '#ffffff', fontFamily: '"Space Grotesk", Arial, sans-serif' }
const container = { padding: '20px 25px' }
const h1 = {
  fontSize: '22px',
  fontWeight: 'bold' as const,
  color: 'hsl(220, 25%, 10%)',
  margin: '0 0 20px',
}
const text = {
  fontSize: '14px',
  color: 'hsl(220, 14%, 30%)',
  lineHeight: '1.5',
  margin: '0 0 25px',
}
const button = {
  backgroundColor: '#643df0',
  color: '#ffffff',
  fontSize: '14px',
  border: '1px solid #643df0',
  borderRadius: '12px',
  padding: '12px 20px',
  textDecoration: 'none',
}
const footer = { fontSize: '12px', color: '#999999', margin: '30px 0 0' }
// Rendered as a text child, which React may HTML-escape: keep this CSS free of >, &, and quotes.
const darkModeCss = `
  @media (prefers-color-scheme: dark) {
    .dm-btn { background-color: #643df0 !important; color: #ffffff !important; }
  }
  [data-ogsc] .dm-btn { background-color: #643df0 !important; color: #ffffff !important; }
  [data-ogsb] .dm-btn { background-color: #643df0 !important; color: #ffffff !important; }
`
