'use server'

import { db } from '@/lib/db'
import { isZohoCampaignsConfigured, subscribeToNewsletter } from '@/lib/zoho-campaigns'

export async function joinWaitlist(data: {
  firstName: string
  email: string
  phone?: string
  newsletter?: boolean
}): Promise<{ success: boolean; error?: string }> {
  const firstName = data.firstName?.trim()
  const email     = data.email?.trim().toLowerCase()
  const phone     = data.phone?.trim() || undefined

  if (!firstName || !email) {
    return { success: false, error: 'Prénom et email sont requis.' }
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { success: false, error: 'Adresse email invalide.' }
  }

  try {
    await db.waitlist.upsert({
      where:  { email },
      update: { firstName, phone: phone ?? null },
      create: { firstName, email, phone },
    })
  } catch (err) {
    console.error('[joinWaitlist]', err)
    return { success: false, error: 'Une erreur est survenue, réessaie ou écris à contact@miadigital.ma.' }
  }

  // Newsletter : uniquement si la case (facultative) a été cochée (RGPD).
  // Une erreur Zoho ne bloque pas l'inscription à la liste d'attente.
  if (data.newsletter === true && isZohoCampaignsConfigured()) {
    try {
      await subscribeToNewsletter({ email, firstName, source: 'Liste d\'attente' })
    } catch (err) {
      console.error('[joinWaitlist] Zoho Campaigns error:', err)
    }
  }

  return { success: true }
}
