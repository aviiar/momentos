# Deploy de Momentos

## Estado

- **GitHub:** https://github.com/aviiar/momentos (público)
- **Vercel (producción):** https://momentos-seven.vercel.app
- **Dominio propio:** shareiscare.ar (+ www) — pendiente de configurar DNS en nic.ar
- **Auto-deploy:** activado. Cada `git push` a `main` actualiza la web sola.

## Flujo de trabajo

```bash
# editar el código...
git add -A
git commit -m "mi cambio"
git push          # Vercel deploya solo en ~1 min
```

## Configurar el dominio shareiscare.ar (en nic.ar)

El dominio ya está agregado al proyecto en Vercel. Falta apuntarlo desde nic.ar.

### Opción A — Registros A (recomendada, más simple)

En el panel de DNS de nic.ar, cargar:

| Tipo | Nombre / Host | Valor          |
|------|---------------|----------------|
| A    | `@` (o vacío) | `76.76.21.21`  |
| A    | `www`         | `76.76.21.21`  |

### Opción B — Delegar nameservers a Vercel

Cambiar los servidores DNS del dominio en nic.ar por:

```
ns1.vercel-dns.com
ns2.vercel-dns.com
```

### Después de configurar

- La propagación tarda de unos minutos hasta 24-48 hs.
- Vercel verifica solo y **emite el certificado SSL (https) automáticamente**.
- Te llega un mail de Vercel cuando queda listo.
