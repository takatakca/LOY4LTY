import { money, pick } from '@/lib/core/i18n';
import { maskPhone } from '@/lib/core/phone';
import type { PageCtx } from '@/lib/core/page';
import { getSettings, memberSegments, recentLedger, stats } from '@/lib/domain/loyalty';
import { ApiForm } from './ApiForm';
import { EnrollmentQr } from './EnrollmentQr';
import { DeviceKeys } from './DeviceKeys';
import { Badge, Card, Empty, Stat } from './ui';

// LOY4LTY screens (lib/domain `sections`): overview, member (enroll / balance), redeem, rules (Premium), devices.
export async function Panel({ ctx, section }: { ctx: PageCtx; section: string; query?: Record<string, string> }) {
  const { lang, merchantId } = ctx;
  switch (section) {
    case '': return <Overview ctx={ctx} />;
    case 'members': return (
      <Card title={pick(lang, 'Inscrire ou consulter', 'Enroll or look up')} icon="user" sub={pick(lang, 'Les points se créditent seuls quand Clover confirme le paiement d’une commande dont le client a un téléphone.', 'Points are credited by themselves when Clover confirms the payment of an order whose customer has a phone.')}>
        <ApiForm action="/api/loyalty/members" lang={lang} fields={[{ name: 'phone', label: pick(lang, 'Téléphone', 'Phone'), type: 'tel', required: true }, { name: 'name', label: pick(lang, 'Prénom', 'First name') }]}
          submit={pick(lang, 'Inscrire / voir le solde', 'Enroll / see balance')} result={pick(lang, '{created?Inscrit.|Déjà membre.} Solde : {member.points} points · Palier : {rewardTier.name} · Carte : {stampCard.stamps}/{stampCard.stampsRequired}', '{created?Enrolled.|Already a member.} Balance: {member.points} points · Tier: {rewardTier.name} · Card: {stampCard.stamps}/{stampCard.stampsRequired}')} />
      </Card>
    );
    case 'redeem': {
      const s = await getSettings(merchantId!);
      return (
        <Card title={pick(lang, 'Échanger des points', 'Redeem points')} icon="gift" sub={pick(lang, `1 point = ${money(s.pointValueCents, lang)} · minimum ${s.minRedeemPoints} points · une fois par commande.`, `1 point = ${money(s.pointValueCents, lang)} · minimum ${s.minRedeemPoints} points · once per order.`)}>
          <ApiForm action="/api/loyalty/redeem" lang={lang} fields={[
            { name: 'phone', label: pick(lang, 'Téléphone', 'Phone'), type: 'tel', required: true },
            { name: 'points', label: 'Points', type: 'number', required: true },
            { name: 'orderId', label: pick(lang, 'ID de commande Clover', 'Clover order ID'), required: true },
          ]} submit={pick(lang, 'Appliquer le rabais', 'Apply the discount')} confirm={pick(lang, 'Appliquer ce rabais à la commande Clover ?', 'Apply this discount to the Clover order?')}
            result={pick(lang, 'Rabais {discountCents|money} · solde {balance} points', 'Discount {discountCents|money} · balance {balance} points')} />
        </Card>
      );
    }
    case 'rules': return <Rules ctx={ctx} />;
    case 'segments': return <Segments ctx={ctx} />;
    case 'enrollment': return <EnrollmentQr lang={lang} />;
    case 'devices': return <DeviceKeys merchantId={merchantId!} lang={lang} kind="loyalty" title={pick(lang, 'Appareils (caisse, borne)', 'Devices (register, kiosk)')}
      hint={pick(lang, 'Une clé par appareil qui consulte ou échange des points (C4ISSE, T4CTILE).', 'One key per device that looks up or redeems points (C4ISSE, T4CTILE).')} canManage={ctx.can('account.devices')} />;
    default: return null;
  }
}

async function Overview({ ctx }: { ctx: PageCtx }) {
  const { lang, merchantId } = ctx;
  const [s, st, ledger] = await Promise.all([getSettings(merchantId!), stats(merchantId!), recentLedger(merchantId!, 30)]);
  const REASON: Record<string, [string, string, 'ok' | 'brand' | 'plain']> = { earn: ['Gagné', 'Earned', 'ok'], redeem: ['Échangé', 'Redeemed', 'brand'], refund: ['Remboursé', 'Refunded', 'plain'], void: ['Annulé', 'Voided', 'plain'], adjust: ['Ajusté', 'Adjusted', 'plain'] };
  return (
    <>
      <div className="grid">
        <Stat label={pick(lang, 'Membres', 'Members')} value={st.members} />
        <Stat label={pick(lang, 'Points en circulation', 'Points outstanding')} value={st.points.toLocaleString(lang === 'en' ? 'en-CA' : 'fr-CA')} note={`${pick(lang, 'valeur', 'worth')} ${money(st.liabilityCents, lang)}`} />
        <Stat label={pick(lang, 'Règle', 'Rule')} value={`${s.pointsPerDollar} pt / $`} note={`1 pt = ${money(s.pointValueCents, lang)} · min ${s.minRedeemPoints}`} />
      </div>
      <Card title={pick(lang, 'Activité récente', 'Recent activity')} icon="log">
        {ledger.length === 0 ? <Empty icon="star">{pick(lang, 'Aucun point gagné ou échangé pour l’instant.', 'No point earned or redeemed yet.')}</Empty> : (
          <div className="table-wrap"><table><thead><tr><th>{pick(lang, 'Client', 'Customer')}</th><th>{pick(lang, 'Quoi', 'What')}</th><th className="right">Points</th><th className="right">{pick(lang, 'Solde', 'Balance')}</th><th>{pick(lang, 'Par', 'By')}</th></tr></thead>
            <tbody>{ledger.map((l, i) => { const [fr, en, tone] = REASON[l.reason] ?? REASON.adjust; return <tr key={i}><td>{maskPhone(l.phone)}</td><td><Badge tone={tone}>{pick(lang, fr, en)}</Badge></td><td className="right">{l.delta > 0 ? `+${l.delta}` : l.delta}</td><td className="right">{l.balanceAfter}</td><td className="muted small">{l.by}</td></tr>; })}</tbody></table></div>
        )}
      </Card>
    </>
  );
}

async function Rules({ ctx }: { ctx: PageCtx }) {
  const { lang, merchantId } = ctx;
  const s = await getSettings(merchantId!);
  if (!ctx.can('loyalty.settings')) return <Card title={pick(lang, 'Règles', 'Rules')} icon="tag"><p className="muted">{`${s.pointsPerDollar} pt / $ · 1 pt = ${money(s.pointValueCents, lang)} · min ${s.minRedeemPoints}`}</p></Card>;
  return (
    <Card title={pick(lang, 'Règles de points', 'Points rules')} icon="tag" sub={pick(lang, 'S’applique aux prochains paiements ; les soldes déjà gagnés ne changent pas.', 'Applies to the next payments; points already earned do not change.')}>
      <ApiForm action="/api/loyalty/settings" method="PUT" fields={[
        { name: 'pointsPerDollar', label: pick(lang, 'Points par dollar', 'Points per dollar'), type: 'number', defaultValue: String(s.pointsPerDollar) },
        { name: 'pointValueCents', label: pick(lang, 'Valeur d’un point (¢)', 'Point value (¢)'), type: 'number', defaultValue: String(s.pointValueCents) },
        { name: 'minRedeemPoints', label: pick(lang, 'Minimum pour échanger', 'Minimum to redeem'), type: 'number', defaultValue: String(s.minRedeemPoints) },
        { name: 'rewardTiers', label: pick(lang, 'Paliers de récompenses (JSON)', 'Reward tiers (JSON)'), type: 'textarea', defaultValue: JSON.stringify(s.rewardTiers, null, 2), placeholder: '[{"id":"silver","name":"Argent","minLifetimePoints":500,"description":"Récompenses Argent"}]' },
        { name: 'stampEnabled', label: pick(lang, 'Carte à tampons', 'Stamp card'), type: 'select', options: [{ value: 'false', label: pick(lang, 'Désactivée', 'Disabled') }, { value: 'true', label: pick(lang, 'Activée', 'Enabled') }], defaultValue: String(s.stampCard.enabled) },
        { name: 'stampsRequired', label: pick(lang, 'Achats pour compléter une carte', 'Purchases to complete a card'), type: 'number', defaultValue: String(s.stampCard.stampsRequired) },
        { name: 'stampRewardPoints', label: pick(lang, 'Points bonus par carte', 'Bonus points per card'), type: 'number', defaultValue: String(s.stampCard.rewardPoints) },
        { name: 'stampTitle', label: pick(lang, 'Nom de la carte', 'Card title'), type: 'text', defaultValue: s.stampCard.title },
      ]} submit={pick(lang, 'Enregistrer', 'Save')} done={pick(lang, 'Règles, paliers et carte enregistrés.', 'Rules, tiers and stamp card saved.')} />
      <p className="muted small">{pick(lang, 'Les paliers sont calculés sur les points gagnés à vie. Les cartes ajoutent un tampon par paiement admissible unique ; un remboursement intégral retire le tampon. Les règles de carte sont verrouillées dès le premier tampon émis.', 'Reward tiers are based on lifetime points earned. Stamp cards add one stamp per eligible unique payment; a full refund removes the stamp. Stamp rules lock after the first stamp is issued.')}</p>
    </Card>
  );
}


async function Segments({ ctx }: { ctx: PageCtx }) {
  const { lang, merchantId } = ctx;
  const groups = await memberSegments(merchantId!);
  const rows = [
    { key: 'newMembers' as const, fr: 'Nouveaux membres · 30 jours', en: 'New members · 30 days', noteFr: 'Membres récemment inscrits.', noteEn: 'Recently enrolled members.' },
    { key: 'activeMembers' as const, fr: 'Actifs · 30 jours', en: 'Active · 30 days', noteFr: 'Membres ayant récemment accumulé ou échangé des points.', noteEn: 'Members with recent point activity.' },
    { key: 'atRiskMembers' as const, fr: 'À risque · 31 à 90 jours', en: 'At risk · 31 to 90 days', noteFr: 'Membres sans activité récente.', noteEn: 'Members without recent activity.' },
    { key: 'dormantMembers' as const, fr: 'Inactifs · plus de 90 jours', en: 'Dormant · over 90 days', noteFr: 'Membres à réactiver.', noteEn: 'Members to win back.' },
    { key: 'topMembers' as const, fr: 'Meilleurs membres · top 10 %', en: 'Top members · top 10%', noteFr: 'Les membres ayant accumulé le plus de points à vie.', noteEn: 'Members with the highest lifetime points earned.' },
  ];
  return (
    <>
      <div className="grid">
        {rows.map((row) => <Stat key={row.key} label={pick(lang, row.fr, row.en)} value={groups.counts[row.key]} />)}
      </div>
      {groups.truncated ? <Card title={pick(lang, 'Liste plafonnée', 'List capped')} icon="help"><p className="muted">{pick(lang, 'Plus de 10 000 membres : les nombres affichés peuvent être incomplets.', 'More than 10,000 members: displayed counts may be incomplete.')}</p></Card> : null}
      {rows.map((row) => {
        const members = groups[row.key];
        return (
          <Card key={row.key} title={pick(lang, row.fr, row.en)} icon="users" sub={pick(lang, row.noteFr, row.noteEn)}>
            {members.length === 0 ? <Empty icon="users">{pick(lang, 'Aucun membre dans ce groupe pour le moment.', 'No members in this group yet.')}</Empty> : (
              <div className="table-wrap"><table><thead><tr><th>{pick(lang, 'Téléphone', 'Phone')}</th><th>{pick(lang, 'Nom', 'Name')}</th><th className="right">{pick(lang, 'Solde', 'Balance')}</th><th className="right">{pick(lang, 'Points à vie', 'Lifetime points')}</th></tr></thead>
                <tbody>{members.map((member) => <tr key={member.phone}><td>{maskPhone(member.phone)}</td><td>{member.name ?? '—'}</td><td className="right">{member.points}</td><td className="right">{member.lifetimePoints}</td></tr>)}</tbody></table></div>
            )}
          </Card>
        );
      })}
      <p className="muted small">{pick(lang, 'Groupes calculés automatiquement à partir de l’activité et des points déjà enregistrés. Aucun message n’est envoyé.', 'Groups are calculated automatically from recorded activity and points. No messages are sent.')}</p>
    </>
  );
}
