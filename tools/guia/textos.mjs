// Textos de la guia en PDF. El català és l'original (resum de les guies de la web);
// el castellà, l'anglès i l'àrab en són traduccions fetes amb IA (Claude): cal que les revisi
// una persona nativa. Els noms oficials es deixen en català perquè la gent els reconegui als tràmits.
// Si canvies la guia de la web, canvia també aquest fitxer i torna a generar els PDF (vegeu README).

const R = "https://www.registresolicitants.cat";

export const LLENGUES = {
  ca: {
    nom: "Català", dir: "ltr",
    titol: "Pisos de Protecció Oficial",
    subtitol: "Guia per demanar un pis protegit a Catalunya",
    noOficial: "Eina ciutadana i no oficial. No té cap relació amb la Generalitat. La informació vàlida és sempre la de les webs oficials.",
    revisat: "Revisat el",
    pagina: "Pàgina",
    passos: {
      t: "En 3 passos",
      items: [
        ["Mira si hi pots optar", "Ingressos, requisits i documents (pàgines 2 i 3)."],
        ["Inscriu-te al Registre", "És gratuït i ho pots fer en qualsevol moment, en línia o a l'oficina d'habitatge."],
        ["Espera els sorteigs dels teus municipis", "Els anuncis surten a la web del Registre (registresolicitants.cat)."],
      ],
    },
    tipus: {
      t: "Quin tipus d'ajuda necessito?",
      items: [
        ["Habitatge amb protecció oficial (HPO)", "de compra, lloguer, lloguer amb opció de compra o dret de superfície, a preu limitat. Cal inscriure's al Registre. És el que explica aquesta guia."],
        ["Habitatges de l'Agència de l'Habitatge de Catalunya", "a preu assequible, amb un cercador propi a agenciahabitatge.gencat.cat."],
        ["Borses de mediació per al lloguer social", "que fan de mediadores entre propietaris i llogaters."],
        ["Si estàs en risc de perdre l'habitatge", "(desnonament, impagaments), ves de seguida a l'oficina d'habitatge o als serveis socials de l'ajuntament: hi ha prestacions d'especial urgència i reallotjament d'emergència."],
        ["Ajuts per pagar el lloguer", "d'un pis del mercat lliure (habitatge.gencat.cat, «ajuts al pagament de l'habitatge»)."],
      ],
    },
    registre: {
      t: "El Registre de Sol·licitants d'Habitatge amb Protecció Oficial",
      items: [
        "És <b>imprescindible</b> per poder tenir un pis amb protecció oficial.",
        "Està <b>sempre obert</b>: t'hi pots inscriure quan vulguis, si vius a Catalunya.",
        "Als sorteigs només hi entren les persones <b>inscrites abans que comenci</b> el procediment. Inscriu-te com abans millor.",
        "La inscripció dura <b>dos anys</b> i s'ha de renovar.",
        "Barcelona i alguns altres municipis tenen <b>registre propi</b>: si hi estàs empadronat/da, adreça't a l'oficina local.",
      ],
    },
    requisits: {
      t: "Requisits",
      intro: "Persones soles o unitats de convivència (persones que viuen o viuran juntes, siguin o no família). Cal complir-los tots:",
      items: [
        "Ser major d'edat o estar emancipat/da.",
        "Estar empadronat/da a Catalunya.",
        "No tenir cap pis en propietat, o que el que tens no sigui adequat (ruïna, infrahabitatge, divorci, maltractaments denunciats, no accessible, massa persones). Viure de lloguer no és cap problema.",
        "No haver renunciat sense causa justificada a un pis protegit o a un sorteig en els últims 5 anys.",
        "Que cap persona de casa sigui en una altra sol·licitud del Registre.",
        "No superar els límits d'ingressos (vegeu «Règims»).",
      ],
    },
    documents: {
      t: "Documents",
      sub: "Tothom ha de portar:",
      items: ["La **sol·licitud d'inscripció** emplenada i **signada per totes les persones majors d'edat** que viureu juntes.", "**Fotocòpia del DNI o NIE** de cada persona.", "**Fotocòpia del llibre de família**, o un document que demostri que viviu junts o que sou parella estable.", "**Certificat d'empadronament** amb la data d'alta. El demanes a l'ajuntament.", "**Justificants d'ingressos** de totes les persones: la declaració de la renda o certificats d'ingressos."],
      siT: "I, a més, només si et passa això:",
      si: [["No fas la declaració de la renda", "declaració responsable, justificants d'ingressos i retencions, i certificat d'Hisenda que no l'has presentada."], ["Separat/da o divorciat/da", "conveni regulador i sentència."], ["Família nombrosa o monoparental", "el títol."], ["Discapacitat del 33% o més", "el certificat de discapacitat. Marca-ho a la sol·licitud."], ["Víctima de violència masclista", "explica-ho a l'oficina: algunes promocions reserven pisos."], ["Risc de desnonament (Llei 24/2015)", "el document específic de la web del Registre."]],
      nota: "Segons el teu cas, a l'oficina et poden demanar altres papers. Font: registresolicitants.cat, «Requisits / Documentació».",
    },
    regims: {
      t: "Règims i límits d'ingressos",
      cap: ["Règim", "Ingressos màxims (pisos qualificats des del 27/02/2025)"],
      files: [
        ["Règim especial", "2,5 vegades l'IRSC"],
        ["Règim general", "5 vegades l'IRSC en àrees de demanda residencial forta i acreditada; 5,5 vegades a la resta"],
        ["Preu concertat", "6,5 vegades l'IRSC"],
      ],
      nota: "L'IRSC és l'Indicador de Renda de Suficiència de Catalunya. El límit en euros depèn del règim, del nombre de persones i, en els pisos més antics, de la zona del municipi. Les taules oficials són a habitatge.gencat.cat.",
    },
    modalitats: {
      t: "Compra, lloguer o opció de compra",
      items: [
        ["Compra", "a un preu màxim fixat. Ha de ser la residència habitual i no el pots llogar sense autorització."],
        ["Lloguer", "amb la renda limitada. També ha de ser el domicili habitual."],
        ["Lloguer amb opció de compra", "llogues el pis i, al cap d'un temps, el pots comprar."],
        ["Dret de superfície", "compres el pis per un temps determinat, però no el sòl."],
      ],
    },
    adjudicacio: {
      t: "Com es reparteixen els pisos",
      items: [
        ["Alerta", "Sovint el Registre avisa que en 30 o 60 dies s'obrirà un procediment en un municipi."],
        ["Inici", "Es publiquen les bases: pisos, règims, preus i requisits."],
        ["Llista provisional", "de persones inscrites que compleixen els requisits."],
        ["Al·legacions", "10 dies hàbils si no hi surts i creus que hi hauries de sortir."],
        ["Llista definitiva", "i data del sorteig."],
        ["Sorteig", "llista ordenada de persones seleccionades i llista d'espera."],
        ["Documentació", "si et seleccionen, tens 10 dies hàbils per presentar-la. Si no ho fas, s'entén que hi renuncies."],
        ["Adjudicació i claus", "signes el contracte i tens 3 mesos per anar-hi a viure."],
      ],
    },
    inscrit: {
      t: "Ja estic inscrit/a. I ara què?",
      items: [
        "<b>Vigila quan caduca</b> (2 anys) i renova-la abans.",
        "<b>Revisa els municipis i el que busques.</b> Per canviar-ho, presenta una instància a l'oficina d'habitatge.",
        "<b>Comunica els canvis</b> d'ingressos, de domicili o de persones.",
        "<b>Quan s'obre un procediment</b> al teu municipi, llegeix-ne les bases. Normalment no cal presentar res.",
        "<b>No renunciïs sense causa justificada</b>: no et podries tornar a inscriure en 5 anys.",
        "<b>Consulta la teva participació</b> a l'àrea privada oficial (idCAT Mòbil o certificat digital). Ningú et demanarà contrasenyes per telèfon o missatge.",
        "<b>Si no hi estàs d'acord</b>, tens un mes per reclamar a la Comissió de Reclamacions d'Habitatge Protegit.",
      ],
    },
    on: {
      t: "On informar-te",
      items: [
        ["Registre de Sol·licitants", `${R}/registre/`],
        ["Sol·licitud d'inscripció", `${R}/registre/solicitud/index.jsp`],
        ["Habitatge (Generalitat)", "habitatge.gencat.cat"],
        ["La teva oficina d'habitatge o consell comarcal (cita prèvia)", "https://www.registresolicitants.cat/registre/apuntate/citaprevia01.jsp"],
      ],
    },
    normativa: "Normativa: Llei 18/2007 del dret a l'habitatge; Decret 106/2009 (Registre i adjudicació); Decret 75/2014; Instrucció 2/2021; Decret llei 2/2025 (límits d'ingressos).",
    credits: "Elaborat amb intel·ligència artificial: Claude, d'Anthropic, n'ha fet el disseny i els textos, per encàrrec i sota la direcció de PACAgraf. Textos redactats a partir de les fonts oficials. Llicència CC BY-SA 4.0.",
    traduccio: "",
  },

  es: {
    nom: "Castellano", dir: "ltr",
    titol: "Pisos de Protección Oficial",
    subtitol: "Guía para pedir un piso protegido en Cataluña",
    noOficial: "Herramienta ciudadana y no oficial. No tiene ninguna relación con la Generalitat. La información válida es siempre la de las webs oficiales.",
    revisat: "Revisado el",
    pagina: "Página",
    passos: {
      t: "En 3 pasos",
      items: [
        ["Comprueba si puedes optar", "Ingresos, requisitos y documentos (páginas 2 y 3)."],
        ["Inscríbete en el Registro", "Es gratuito y puedes hacerlo en cualquier momento, en línea o en la oficina de vivienda."],
        ["Espera los sorteos de tus municipios", "Los anuncios salen en la web del Registro (registresolicitants.cat)."],
      ],
    },
    tipus: {
      t: "¿Qué tipo de ayuda necesito?",
      items: [
        ["Vivienda con protección oficial (HPO)", "de compra, alquiler, alquiler con opción de compra o derecho de superficie, a precio limitado. Hay que inscribirse en el Registro. Es lo que explica esta guía."],
        ["Viviendas de la Agència de l'Habitatge de Catalunya", "a precio asequible, con un buscador propio en agenciahabitatge.gencat.cat."],
        ["Bolsas de mediación para el alquiler social", "que hacen de mediadoras entre propietarios e inquilinos."],
        ["Si corres el riesgo de perder la vivienda", "(desahucio, impagos), ve enseguida a la oficina de vivienda o a los servicios sociales del ayuntamiento: hay prestaciones de especial urgencia y realojo de emergencia."],
        ["Ayudas para pagar el alquiler", "de un piso del mercado libre (habitatge.gencat.cat, «ajuts al pagament de l'habitatge»)."],
      ],
    },
    registre: {
      t: "El Registro de Solicitantes de Vivienda con Protección Oficial",
      items: [
        "Es <b>imprescindible</b> para poder tener un piso con protección oficial.",
        "Está <b>siempre abierto</b>: puedes inscribirte cuando quieras, si vives en Cataluña.",
        "En los sorteos solo entran las personas <b>inscritas antes de que empiece</b> el procedimiento. Inscríbete cuanto antes.",
        "La inscripción dura <b>dos años</b> y hay que renovarla.",
        "Barcelona y algunos otros municipios tienen <b>registro propio</b>: si estás empadronado/a allí, dirígete a la oficina local.",
      ],
    },
    requisits: {
      t: "Requisitos",
      intro: "Personas solas o unidades de convivencia (personas que viven o vivirán juntas, sean o no familia). Hay que cumplirlos todos:",
      items: [
        "Ser mayor de edad o estar emancipado/a.",
        "Estar empadronado/a en Cataluña.",
        "No tener ningún piso en propiedad, o que el que tienes no sea adecuado (ruina, infravivienda, divorcio, malos tratos denunciados, no accesible, demasiadas personas). Vivir de alquiler no es ningún problema.",
        "No haber renunciado sin causa justificada a un piso protegido o a un sorteo en los últimos 5 años.",
        "Que ninguna persona de casa esté en otra solicitud del Registro.",
        "No superar los límites de ingresos (ver «Regímenes»).",
      ],
    },
    documents: {
      t: "Documentos",
      sub: "Todo el mundo tiene que llevar:",
      items: ["La **solicitud de inscripción** rellenada y **firmada por todas las personas mayores de edad** que viviréis juntas.", "**Fotocopia del DNI o NIE** de cada persona.", "**Fotocopia del libro de familia**, o un documento que demuestre que vivís juntos o que sois pareja estable.", "**Certificado de empadronamiento** con la fecha de alta. Lo pides en el ayuntamiento.", "**Justificantes de ingresos** de todas las personas: la declaración de la renta o certificados de ingresos."],
      siT: "Y, además, solo si te pasa esto:",
      si: [["No haces la declaración de la renta", "declaración responsable, justificantes de ingresos y retenciones, y certificado de Hacienda de que no la has presentado."], ["Separado/a o divorciado/a", "convenio regulador y sentencia."], ["Familia numerosa o monoparental", "el título."], ["Discapacidad del 33% o más", "el certificado de discapacidad. Márcalo en la solicitud."], ["Víctima de violencia machista", "explícalo en la oficina: algunas promociones reservan pisos."], ["Riesgo de desahucio (Ley 24/2015)", "el documento específico de la web del Registro."]],
      nota: "Según tu caso, en la oficina te pueden pedir otros papeles. Fuente: registresolicitants.cat, «Requisits / Documentació».",
    },
    regims: {
      t: "Regímenes y límites de ingresos",
      cap: ["Régimen", "Ingresos máximos (pisos calificados desde el 27/02/2025)"],
      files: [
        ["Régimen especial", "2,5 veces el IRSC"],
        ["Régimen general", "5 veces el IRSC en áreas de demanda residencial fuerte y acreditada; 5,5 veces en el resto"],
        ["Precio concertado", "6,5 veces el IRSC"],
      ],
      nota: "El IRSC es el Indicador de Renta de Suficiencia de Cataluña. El límite en euros depende del régimen, del número de personas y, en los pisos más antiguos, de la zona del municipio. Las tablas oficiales están en habitatge.gencat.cat.",
    },
    modalitats: {
      t: "Compra, alquiler u opción de compra",
      items: [
        ["Compra", "a un precio máximo fijado. Debe ser la residencia habitual y no puedes alquilarlo sin autorización."],
        ["Alquiler", "con la renta limitada. También debe ser el domicilio habitual."],
        ["Alquiler con opción de compra", "alquilas el piso y, al cabo de un tiempo, puedes comprarlo."],
        ["Derecho de superficie", "compras el piso por un tiempo determinado, pero no el suelo."],
      ],
    },
    adjudicacio: {
      t: "Cómo se reparten los pisos",
      items: [
        ["Alerta", "A menudo el Registro avisa de que en 30 o 60 días se abrirá un procedimiento en un municipio."],
        ["Inicio", "Se publican las bases: pisos, regímenes, precios y requisitos."],
        ["Lista provisional", "de personas inscritas que cumplen los requisitos."],
        ["Alegaciones", "10 días hábiles si no sales en ella y crees que deberías salir."],
        ["Lista definitiva", "y fecha del sorteo."],
        ["Sorteo", "lista ordenada de personas seleccionadas y lista de espera."],
        ["Documentación", "si te seleccionan, tienes 10 días hábiles para presentarla. Si no lo haces, se entiende que renuncias."],
        ["Adjudicación y llaves", "firmas el contrato y tienes 3 meses para ir a vivir allí."],
      ],
    },
    inscrit: {
      t: "Ya estoy inscrito/a. ¿Y ahora qué?",
      items: [
        "<b>Vigila cuándo caduca</b> (2 años) y renuévala antes.",
        "<b>Revisa los municipios y lo que buscas.</b> Para cambiarlo, presenta una instancia en la oficina de vivienda.",
        "<b>Comunica los cambios</b> de ingresos, de domicilio o de personas.",
        "<b>Cuando se abre un procedimiento</b> en tu municipio, lee sus bases. Normalmente no hay que presentar nada.",
        "<b>No renuncies sin causa justificada</b>: no podrías volver a inscribirte en 5 años.",
        "<b>Consulta tu participación</b> en el área privada oficial (idCAT Mòbil o certificado digital). Nadie te pedirá contraseñas por teléfono o mensaje.",
        "<b>Si no estás de acuerdo</b>, tienes un mes para reclamar ante la Comissió de Reclamacions d'Habitatge Protegit.",
      ],
    },
    on: {
      t: "Dónde informarte",
      items: [
        ["Registro de Solicitantes", `${R}/registre/`],
        ["Solicitud de inscripción", `${R}/registre/solicitud/index.jsp`],
        ["Vivienda (Generalitat)", "habitatge.gencat.cat"],
        ["Tu oficina de vivienda o consejo comarcal (cita previa)", "https://www.registresolicitants.cat/registre/apuntate/citaprevia01.jsp"],
      ],
    },
    normativa: "Normativa: Ley 18/2007 del derecho a la vivienda; Decreto 106/2009 (Registro y adjudicación); Decreto 75/2014; Instrucción 2/2021; Decreto ley 2/2025 (límites de ingresos).",
    credits: "Elaborado con inteligencia artificial: Claude, de Anthropic, ha hecho el diseño y los textos, por encargo y bajo la dirección de PACAgraf. Textos redactados a partir de las fuentes oficiales. Licencia CC BY-SA 4.0.",
    traduccio: "Traducción automática del original en catalán. En caso de duda, vale el original y las webs oficiales.",
  },

  en: {
    nom: "English", dir: "ltr",
    titol: "Officially Protected Housing",
    subtitol: "A guide to applying for protected (subsidised) housing in Catalonia",
    noOficial: "A citizen-run, unofficial tool. It has no connection with the Government of Catalonia (Generalitat). Only the official websites are authoritative.",
    revisat: "Reviewed on",
    pagina: "Page",
    passos: {
      t: "In 3 steps",
      items: [
        ["Check whether you qualify", "Income, requirements and documents (pages 2 and 3)."],
        ["Sign up for the Register", "It is free and you can do it at any time, online or at your local housing office."],
        ["Wait for the draws in your chosen towns", "Announcements are published on the Register's website (registresolicitants.cat)."],
      ],
    },
    tipus: {
      t: "What kind of help do I need?",
      items: [
        ["Officially protected housing (HPO)", "to buy, rent, rent-to-buy or with a surface right, at a capped price. You must sign up for the Register. This is what this guide covers."],
        ["Homes from the Catalan Housing Agency", "(Agència de l'Habitatge de Catalunya) at affordable prices, with their own search tool at agenciahabitatge.gencat.cat."],
        ["Social rental mediation schemes", "(borses de mediació), which mediate between landlords and tenants."],
        ["If you are at risk of losing your home", "(eviction, unpaid rent or mortgage), go straight away to your housing office or the town council's social services: there are emergency grants and emergency rehousing."],
        ["Help to pay the rent", "of a private-market flat (habitatge.gencat.cat, \"ajuts al pagament de l'habitatge\")."],
      ],
    },
    registre: {
      t: "The Register of Applicants for Protected Housing",
      items: [
        "Being on it is <b>essential</b> to get officially protected housing.",
        "It is <b>always open</b>: you can sign up whenever you like, if you live in Catalonia.",
        "Only people <b>registered before a procedure starts</b> enter its draw. Sign up as soon as possible.",
        "Registration lasts <b>two years</b> and must be renewed.",
        "Barcelona and a few other towns have <b>their own register</b>: if you are registered as a resident there, contact the local office.",
      ],
    },
    requisits: {
      t: "Requirements",
      intro: "Single people or households (people who live or will live together, related or not). You must meet all of them:",
      items: [
        "Be of legal age (18) or legally emancipated.",
        "Be registered as a resident (empadronat) in Catalonia.",
        "Not own a home, or the one you own is not suitable (ruin, substandard, divorce, reported abuse, not accessible, overcrowded). Renting is not a problem.",
        "Not have turned down a protected home or a draw without good reason in the last 5 years.",
        "Nobody in your household is part of another application on the Register.",
        "Not exceed the income limits (see \"Schemes\").",
      ],
    },
    documents: {
      t: "Documents",
      sub: "Everyone must bring:",
      items: ["The **registration application**, filled in and **signed by every adult** who will live together.", "**A photocopy of the DNI or NIE** (ID) of each person.", "**A photocopy of the family book** (llibre de família), or a document proving that you live together or are a stable couple.", "**Certificate of residence** (certificat d'empadronament) showing the date you registered. Ask for it at the town council.", "**Proof of income** for everyone: the tax return (declaració de la renda) or income certificates."],
      siT: "And also, only if this applies to you:",
      si: [["You don't file a tax return", "a signed statement (declaració responsable), proof of income and tax withheld, and a Tax Agency certificate saying you have not filed one."], ["Separated or divorced", "separation agreement (conveni regulador) and court ruling."], ["Large or single-parent family", "the official family certificate (títol)."], ["Disability of 33% or more", "the disability certificate. Tick it on the application."], ["Victim of gender-based violence", "tell the office: some developments reserve homes."], ["Risk of eviction (Law 24/2015)", "the specific form on the Register's website."]],
      nota: "Depending on your case, the office may ask for other papers. Source: registresolicitants.cat, \"Requisits / Documentació\".",
    },
    regims: {
      t: "Schemes and income limits",
      cap: ["Scheme", "Maximum income (homes approved since 27/02/2025)"],
      files: [
        ["Special scheme (règim especial)", "2.5 times the IRSC"],
        ["General scheme (règim general)", "5 times the IRSC in areas of strong, proven housing demand; 5.5 times elsewhere"],
        ["Agreed price (preu concertat)", "6.5 times the IRSC"],
      ],
      nota: "The IRSC is Catalonia's Sufficiency Income Indicator. The limit in euros depends on the scheme, the number of people and, for older homes, the zone of the town. The official tables are at habitatge.gencat.cat.",
    },
    modalitats: {
      t: "Buy, rent or rent-to-buy",
      items: [
        ["Buy", "at a fixed maximum price. It must be your main home and you cannot rent it out without permission."],
        ["Rent", "at a capped rent. It must also be your main home."],
        ["Rent-to-buy", "you rent the home and, after some time, you can buy it."],
        ["Surface right", "you buy the home for a set period, but not the land."],
      ],
    },
    adjudicacio: {
      t: "How the homes are allocated",
      items: [
        ["Alert", "The Register often announces that a procedure will open in a town in 30 or 60 days."],
        ["Start", "The rules (bases) are published: homes, schemes, prices and requirements."],
        ["Provisional list", "of registered people who meet the requirements."],
        ["Objections", "10 working days if you are not on it and think you should be."],
        ["Final list", "and draw date."],
        ["Draw", "an ordered list of selected people and a waiting list."],
        ["Documents", "if you are selected, you have 10 working days to submit them. Otherwise you are considered to have withdrawn."],
        ["Allocation and keys", "you sign the contract and have 3 months to move in."],
      ],
    },
    inscrit: {
      t: "I'm already registered. What now?",
      items: [
        "<b>Watch the expiry date</b> (2 years) and renew before it.",
        "<b>Check your towns and what you are looking for.</b> To change them, submit a request at the housing office.",
        "<b>Report any changes</b> in income, address or household members.",
        "<b>When a procedure opens</b> in your town, read its rules. Usually you don't need to submit anything.",
        "<b>Don't turn a home down without good reason</b>: you could not register again for 5 years.",
        "<b>Check your participation</b> in the official private area (idCAT Mòbil or digital certificate). Nobody will ask you for passwords by phone or message.",
        "<b>If you disagree</b>, you have one month to appeal to the Protected Housing Complaints Commission.",
      ],
    },
    on: {
      t: "Where to find out more",
      items: [
        ["Register of Applicants", `${R}/registre/`],
        ["Registration application", `${R}/registre/solicitud/index.jsp`],
        ["Housing (Generalitat)", "habitatge.gencat.cat"],
        ["Your housing office or county council (appointments)", "https://www.registresolicitants.cat/registre/apuntate/citaprevia01.jsp"],
      ],
    },
    normativa: "Legislation: Law 18/2007 on the right to housing; Decree 106/2009 (Register and allocation); Decree 75/2014; Instruction 2/2021; Decree-law 2/2025 (income limits).",
    credits: "Made with artificial intelligence: Claude, by Anthropic, did the design and the texts, commissioned and directed by PACAgraf. Texts based on the official sources. Licence CC BY-SA 4.0.",
    traduccio: "Machine translation of the Catalan original. If in doubt, the original and the official websites prevail.",
  },

  ar: {
    nom: "العربية", dir: "rtl",
    titol: "السكن المحمي رسميًا",
    subtitol: "دليل لطلب سكن محمي (مدعوم) في كتالونيا",
    noOficial: "أداة مدنية غير رسمية، لا علاقة لها بحكومة كتالونيا (Generalitat). المعلومات الصحيحة هي دائمًا ما تنشره المواقع الرسمية.",
    revisat: "تمت المراجعة في",
    pagina: "صفحة",
    passos: {
      t: "في 3 خطوات",
      items: [
        ["تحقّق مما إذا كنت مؤهلًا", "الدخل والشروط والوثائق (الصفحتان 2 و3)."],
        ["سجّل في السجل", "التسجيل مجاني ويمكنك القيام به في أي وقت، عبر الإنترنت أو في مكتب السكن."],
        ["انتظر القرعات في البلديات التي اخترتها", "تُنشر الإعلانات على موقع السجل (registresolicitants.cat)."],
      ],
    },
    tipus: {
      t: "ما نوع المساعدة التي أحتاجها؟",
      items: [
        ["السكن المحمي رسميًا (HPO)", "للشراء أو الإيجار أو الإيجار مع خيار الشراء أو حق السطح، بسعر محدد. يجب التسجيل في السجل. هذا ما يشرحه هذا الدليل."],
        ["مساكن وكالة الإسكان في كتالونيا", "(Agència de l'Habitatge de Catalunya) بأسعار معقولة، ولها محرك بحث خاص على agenciahabitatge.gencat.cat."],
        ["برامج الوساطة للإيجار الاجتماعي", "(borses de mediació) التي تتوسط بين المالكين والمستأجرين."],
        ["إذا كنت معرّضًا لفقدان مسكنك", "(إخلاء، ديون غير مدفوعة)، توجّه فورًا إلى مكتب السكن أو الخدمات الاجتماعية في البلدية: توجد مساعدات طارئة وإعادة إسكان عاجلة."],
        ["مساعدات لدفع الإيجار", "لشقة في السوق الحرة (habitatge.gencat.cat، «ajuts al pagament de l'habitatge»)."],
      ],
    },
    registre: {
      t: "سجل طالبي السكن المحمي رسميًا",
      items: [
        "التسجيل فيه <b>ضروري</b> للحصول على سكن محمي رسميًا.",
        "السجل <b>مفتوح دائمًا</b>: يمكنك التسجيل متى شئت إذا كنت تعيش في كتالونيا.",
        "لا يدخل القرعة إلا <b>المسجّلون قبل بدء</b> الإجراء. سجّل في أقرب وقت ممكن.",
        "يدوم التسجيل <b>سنتين</b> ويجب تجديده.",
        "لبرشلونة وبعض البلديات الأخرى <b>سجل خاص</b>: إذا كنت مسجّلًا كمقيم هناك، توجّه إلى المكتب المحلي.",
      ],
    },
    requisits: {
      t: "الشروط",
      intro: "أشخاص بمفردهم أو أسر معيشية (أشخاص يعيشون أو سيعيشون معًا، سواء كانوا عائلة أم لا). يجب استيفاء جميع الشروط:",
      items: [
        "أن تكون بالغًا (18 سنة) أو مستقلًا قانونيًا.",
        "أن تكون مسجّلًا كمقيم (empadronat) في كتالونيا.",
        "ألا تملك أي مسكن، أو أن يكون مسكنك غير ملائم (متهدم، غير صالح للسكن، طلاق، سوء معاملة مُبلّغ عنه، غير ميسّر للوصول، اكتظاظ). العيش بالإيجار ليس مشكلة.",
        "ألا تكون قد رفضت دون سبب مبرر سكنًا محميًا أو قرعة خلال السنوات الخمس الأخيرة.",
        "ألا يكون أي فرد من أسرتك ضمن طلب آخر في السجل.",
        "ألا يتجاوز دخلك الحدود المسموح بها (انظر «الأنظمة»).",
      ],
    },
    documents: {
      t: "الوثائق",
      sub: "على الجميع إحضار:",
      items: ["**طلب التسجيل** مملوءًا و**موقّعًا من جميع البالغين** الذين سيعيشون معًا.", "**نسخة من DNI أو NIE** (الهوية) لكل شخص.", "**نسخة من دفتر العائلة** (llibre de família)، أو وثيقة تثبت أنكم تعيشون معًا أو أنكم شريكان مستقران.", "**شهادة الإقامة** (certificat d'empadronament) مع تاريخ التسجيل. تطلبها من البلدية.", "**إثباتات الدخل** لجميع الأشخاص: التصريح الضريبي (declaració de la renda) أو شهادات الدخل."],
      siT: "وبالإضافة إلى ذلك، فقط في هذه الحالات:",
      si: [["لا تقدّم تصريحًا ضريبيًا", "تصريح بالمسؤولية (declaració responsable)، وإثباتات الدخل والاقتطاعات، وشهادة من مصلحة الضرائب تفيد بأنك لم تقدّمه."], ["منفصل أو مطلّق", "اتفاقية الانفصال (conveni regulador) والحكم."], ["عائلة كبيرة أو أحادية الوالد", "الشهادة الرسمية (títol)."], ["إعاقة بنسبة 33% أو أكثر", "شهادة الإعاقة. أشِر إلى ذلك في الطلب."], ["ضحية عنف قائم على النوع الاجتماعي", "أخبر المكتب بذلك: بعض المشاريع تخصّص مساكن."], ["خطر الإخلاء (القانون 24/2015)", "الوثيقة الخاصة الموجودة على موقع السجل."]],
      nota: "حسب حالتك، قد يطلب منك المكتب أوراقًا أخرى. المصدر: registresolicitants.cat، «Requisits / Documentació».",
    },
    regims: {
      t: "الأنظمة وحدود الدخل",
      cap: ["النظام", "الحد الأقصى للدخل (المساكن المعتمدة منذ 27/02/2025)"],
      files: [
        ["النظام الخاص (règim especial)", "2.5 مرة مؤشر IRSC"],
        ["النظام العام (règim general)", "5 مرات مؤشر IRSC في المناطق ذات الطلب السكني المرتفع والمثبت؛ 5.5 مرة في غيرها"],
        ["السعر المتفق عليه (preu concertat)", "6.5 مرة مؤشر IRSC"],
      ],
      nota: "IRSC هو مؤشر دخل الكفاية في كتالونيا. يعتمد الحد باليورو على النظام وعدد الأشخاص، وفي المساكن الأقدم على منطقة البلدية. الجداول الرسمية على habitatge.gencat.cat.",
    },
    modalitats: {
      t: "شراء أو إيجار أو إيجار مع خيار الشراء",
      items: [
        ["الشراء", "بسعر أقصى محدد. يجب أن يكون مسكنك الرئيسي ولا يمكنك تأجيره دون إذن."],
        ["الإيجار", "بإيجار محدد السقف. يجب أن يكون أيضًا مسكنك الرئيسي."],
        ["الإيجار مع خيار الشراء", "تستأجر المسكن ويمكنك شراؤه بعد مدة."],
        ["حق السطح", "تشتري المسكن لمدة محددة، دون الأرض."],
      ],
    },
    adjudicacio: {
      t: "كيف تُوزَّع المساكن",
      items: [
        ["تنبيه", "غالبًا ما يعلن السجل أن إجراءً سيُفتح في بلدية ما خلال 30 أو 60 يومًا."],
        ["البداية", "تُنشر الشروط (bases): المساكن والأنظمة والأسعار والمتطلبات."],
        ["القائمة المؤقتة", "للمسجّلين الذين يستوفون الشروط."],
        ["الاعتراضات", "10 أيام عمل إذا لم يظهر اسمك وتعتقد أنه يجب أن يظهر."],
        ["القائمة النهائية", "وتاريخ القرعة."],
        ["القرعة", "قائمة مرتبة بالأشخاص المختارين وقائمة انتظار."],
        ["الوثائق", "إذا تم اختيارك، لديك 10 أيام عمل لتقديمها. وإلا يُعتبر أنك تنازلت."],
        ["التخصيص والمفاتيح", "توقّع العقد ولديك 3 أشهر للانتقال إليه."],
      ],
    },
    inscrit: {
      t: "أنا مسجّل بالفعل. ماذا الآن؟",
      items: [
        "<b>انتبه لتاريخ انتهاء التسجيل</b> (سنتان) وجدّده قبله.",
        "<b>راجع البلديات وما تبحث عنه.</b> لتغييرها، قدّم طلبًا في مكتب السكن.",
        "<b>أبلغ عن أي تغيير</b> في الدخل أو العنوان أو أفراد الأسرة.",
        "<b>عندما يُفتح إجراء</b> في بلديتك، اقرأ شروطه. عادةً لا حاجة لتقديم أي شيء.",
        "<b>لا ترفض دون سبب مبرر</b>: لن تتمكن من التسجيل مجددًا لمدة 5 سنوات.",
        "<b>تحقّق من مشاركتك</b> في المنطقة الخاصة الرسمية (idCAT Mòbil أو شهادة رقمية). لن يطلب منك أحد كلمات مرور عبر الهاتف أو الرسائل.",
        "<b>إذا كنت غير موافق</b>، لديك شهر واحد للتظلّم أمام لجنة شكاوى السكن المحمي.",
      ],
    },
    on: {
      t: "أين تجد المعلومات",
      items: [
        ["سجل الطالبين", `${R}/registre/`],
        ["طلب التسجيل", `${R}/registre/solicitud/index.jsp`],
        ["السكن (حكومة كتالونيا)", "habitatge.gencat.cat"],
        ["مكتب السكن أو المجلس المحلي للمنطقة (حجز موعد)", "https://www.registresolicitants.cat/registre/apuntate/citaprevia01.jsp"],
      ],
    },
    normativa: "التشريعات: القانون 18/2007 بشأن الحق في السكن؛ المرسوم 106/2009 (السجل والتخصيص)؛ المرسوم 75/2014؛ التعليمة 2/2021؛ المرسوم بقانون 2/2025 (حدود الدخل).",
    credits: "أُعدّ بالذكاء الاصطناعي: قام Claude من Anthropic بالتصميم وكتابة النصوص، بتكليف من PACAgraf وتحت إشرافه. النصوص مستندة إلى المصادر الرسمية. الترخيص CC BY-SA 4.0.",
    traduccio: "ترجمة آلية للنص الأصلي بالكتالانية. عند الشك، يُعتمد الأصل والمواقع الرسمية.",
  },
};
