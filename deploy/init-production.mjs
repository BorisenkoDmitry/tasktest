import {randomBytes} from 'node:crypto'
import {writeFileSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'

const domain=process.argv[2]
if(!domain||!/^([a-z0-9][a-z0-9-]*\.)+[a-z]{2,}$/.test(domain)){
 throw new Error('Укажите DNS-имя сервиса без схемы и пути')
}
const url='https://'+domain
const example=readFileSync(new URL('../.env.example',import.meta.url),'utf8')
const config=Object.fromEntries(example.split(/\r?\n/).filter(x=>/^[A-Z_]+=/.test(x)).map(line=>{
 const [key,value]=line.split('=')
 return [key,value==='GENERATE'?randomBytes(40).toString('hex'):value]
}))
Object.assign(config,{
 NODE_ENV:'production',
 FRONTEND_DOMAIN:url,
 BACKEND_DOMAIN:url,
 APP_CORS_ORIGINS:url,
 MAX_PUBLIC_URL:url,
 DATABASE_NAME:'tasktest',
 DATABASE_USERNAME:'tasktest',
 MAIL_DEFAULT_EMAIL:'noreply@'+domain,
 MAIL_USER:'',
 MAIL_PASSWORD:'',
})
const out=resolve(process.argv[3]||'.env.production')
const body=Object.entries(config).map(([key,value])=>key+'='+value).join('\n')
writeFileSync(out,body+'\n',{flag:'wx',mode:0o600})
console.log('Созданы индивидуальные параметры сервера. Сохраните файл вне Git с правами 600.')
