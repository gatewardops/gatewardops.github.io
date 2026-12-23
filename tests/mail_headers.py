"""Email headers for the header check. The formats are the ones real mail systems write. Everything else is an example:
example.org sends, example.com receives, bank.example is the victim of a forger, and no..one@ is an address nobody can have.

CASES: (name, verdict, header). The verdict is the class of the result's headline: pass, warn, fail or info.
"""

MSG = """From: Example Shop <news@example.org>
To: you@example.com
Subject: Your order
Date: Tue, 01 Dec 2026 10:00:00 +0000
Message-ID: <1234@example.org>
"""
FAKE = """From: Example Bank <service@bank.example>
To: you@example.com
Subject: Your account
Date: Tue, 01 Dec 2026 10:00:00 +0000
Message-ID: <1234@bank.example>
"""
OWN_HOP = """Received: from app1.example.org (localhost [127.0.0.1]) by mail.example.org (Postfix) with ESMTP id 7F2A1; Tue, 01 Dec 2026 10:00:01 +0000
"""
FORGED = """Authentication-Results: mx.bank.example; spf=pass smtp.mailfrom=bank.example; dkim=pass header.d=bank.example; dmarc=pass (p=REJECT) header.from=bank.example
"""
POSTFIX = """Return-Path: <bounce@example.org>
Delivered-To: you@example.com
Received: from mail.example.org (mail.example.org [203.0.113.5])
\t(using TLSv1.3 with cipher TLS_AES_256_GCM_SHA384 (256/256 bits))
\tby mx.example.com (Postfix) with ESMTPS id 4T9xQ
\tfor <you@example.com>; Tue, 01 Dec 2026 10:00:03 +0000 (UTC)
"""
EVIL = """Return-Path: <x@evil.example>
Received: from evil.example (evil.example [203.0.113.66]) by mx.example.com (Postfix) with ESMTP id 4T9xR; Tue, 01 Dec 2026 10:00:03 +0000
"""

GOOD = {
    "Gmail": """Delivered-To: you@example.com
Received: by 2002:a05:7300:1234:b0:100:aaaa:bbbb with SMTP id x1csp123456dyk;
        Tue, 1 Dec 2026 02:00:04 -0800 (PST)
X-Received: by 2002:a17:902:e5c3:b0:215:aaaa:cccc with SMTP id u3mr1234plf.1.1764583204000;
        Tue, 01 Dec 2026 02:00:04 -0800 (PST)
ARC-Authentication-Results: i=1; mx.google.com;
       dkim=pass header.i=@example.org header.s=sel header.b=AbCdEfGh;
       spf=pass (google.com: domain of bounce@example.org designates 203.0.113.5 as permitted sender) smtp.mailfrom=bounce@example.org;
       dmarc=pass (p=REJECT sp=REJECT dis=NONE) header.from=example.org
Return-Path: <bounce@example.org>
Received: from mail.example.org (mail.example.org. [203.0.113.5])
        by mx.google.com with ESMTPS id d9443c01a7336si123456plg.1.2026.12.01.02.00.03
        for <you@example.com>
        (version=TLS1_3 cipher=TLS_AES_256_GCM_SHA384 bits=256/256);
        Tue, 01 Dec 2026 02:00:03 -0800 (PST)
Received-SPF: pass (google.com: domain of bounce@example.org designates 203.0.113.5 as permitted sender) client-ip=203.0.113.5;
Authentication-Results: mx.google.com;
       dkim=pass header.i=@example.org header.s=sel header.b=AbCdEfGh;
       spf=pass (google.com: domain of bounce@example.org designates 203.0.113.5 as permitted sender) smtp.mailfrom=bounce@example.org;
       dmarc=pass (p=REJECT sp=REJECT dis=NONE) header.from=example.org
""" + OWN_HOP + MSG,
    "Gmail to Gmail": """Delivered-To: you@example.com
Received: by 2002:a05:7300:1234:b0:100:aaaa:bbbb with SMTP id x1csp123456dyk; Tue, 1 Dec 2026 02:00:04 -0800 (PST)
ARC-Authentication-Results: i=1; mx.google.com; dkim=pass header.i=@gmail.com header.s=20230601 header.b=AbCd; spf=pass (google.com: domain of no..one@gmail.com designates 209.85.220.41 as permitted sender) smtp.mailfrom=no..one@gmail.com; dmarc=pass (p=NONE sp=QUARANTINE dis=NONE) header.from=gmail.com
Return-Path: <no..one@gmail.com>
Received: from mail-sor-f41.google.com (mail-sor-f41.google.com. [209.85.220.41]) by mx.google.com with SMTPS id a1sor123.2026.12.01.02.00.03 for <you@example.com> (Google Transport Security); Tue, 01 Dec 2026 02:00:03 -0800 (PST)
Received-SPF: pass (google.com: domain of no..one@gmail.com designates 209.85.220.41 as permitted sender) client-ip=209.85.220.41;
Authentication-Results: mx.google.com; dkim=pass header.i=@gmail.com header.s=20230601 header.b=AbCd; spf=pass (google.com: domain of no..one@gmail.com designates 209.85.220.41 as permitted sender) smtp.mailfrom=no..one@gmail.com; dmarc=pass (p=NONE sp=QUARANTINE dis=NONE) header.from=gmail.com
From: Example Sender <no..one@gmail.com>
To: you@example.com
Subject: Hello
Date: Tue, 1 Dec 2026 11:00:00 +0100
Message-ID: <1234@mail.example>
""",
    "Microsoft 365": """Received: from DB8PR03MB1234.eurprd03.prod.outlook.com (2603:10a6:10:1::24) by
 AS8PR03MB5678.eurprd03.prod.outlook.com with HTTPS; Tue, 1 Dec 2026 10:00:06 +0000
Received: from DUZPR01CA0001.eurprd01.prod.exchangelabs.com
 (2603:10a6:10:46b::11) by DB8PR03MB1234.eurprd03.prod.outlook.com
 (2603:10a6:10:1::17) with Microsoft SMTP Server (version=TLS1_2,
 cipher=TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384) id 15.20.8207.17; Tue, 1 Dec
 2026 10:00:04 +0000
Received: from DB5PEPF00014B9E.eurprd02.prod.outlook.com
 (2603:10a6:10:46b:cafe::9b) by DUZPR01CA0001.outlook.office365.com
 (2603:10a6:10:46b::11) with Microsoft SMTP Server (version=TLS1_3,
 cipher=TLS_AES_256_GCM_SHA384) id 15.20.8230.11 via Frontend Transport; Tue,
 1 Dec 2026 10:00:04 +0000
Authentication-Results: spf=pass (sender IP is 203.0.113.5)
 smtp.mailfrom=example.org; dkim=pass (signature was verified)
 header.d=example.org;dmarc=pass action=none
 header.from=example.org;compauth=pass reason=100
Received-SPF: Pass (protection.outlook.com: domain of example.org designates
 203.0.113.5 as permitted sender) receiver=protection.outlook.com;
 client-ip=203.0.113.5; helo=mail.example.org; pr=C
Received: from mail.example.org (203.0.113.5) by
 DB5PEPF00014B9E.mail.protection.outlook.com (10.167.8.171) with Microsoft SMTP
 Server (version=TLS1_3, cipher=TLS_AES_256_GCM_SHA384) id 15.20.8230.7 via
 Frontend Transport; Tue, 1 Dec 2026 10:00:03 +0000
""" + OWN_HOP + MSG + """Return-Path: bounce@example.org
X-Forefront-Antispam-Report: CIP:203.0.113.5;CTRY:DE;LANG:en;SCL:1;SRV:;IPV:NLI;SFV:NSPM;H:mail.example.org;CAT:NONE;DIR:INB;
""",
    "Microsoft 365, sender with IPv6 and a bare name": """Received: from DB8PR03MB1234.eurprd03.prod.outlook.com (2603:10a6:10:1::24) by AS8PR03MB5678.eurprd03.prod.outlook.com with HTTPS; Tue, 1 Dec 2026 10:00:06 +0000
Authentication-Results: spf=pass (sender IP is 2001:db8::5) smtp.mailfrom=example.org; dkim=pass (signature was verified) header.d=example.org;dmarc=bestguesspass action=none header.from=example.org;compauth=pass reason=109
Received: from MAILSRV (2001:db8::5) by DB5PEPF00014B9E.mail.protection.outlook.com (2603:10a6:18:3::1) with Microsoft SMTP Server id 15.20.8230.7 via Frontend Transport; Tue, 1 Dec 2026 10:00:03 +0000
""" + MSG,
    "GMX": """Return-Path: <bounce@example.org>
Authentication-Results: gmx.net; dkim=pass header.i=@example.org
Received: from mail.example.org ([203.0.113.5]) by mx-ha.gmx.net (mxgmx016
 [212.227.15.9]) with ESMTPS (Nemesis) id 1MSrvH-1nJ8Ww2Xvx-00UMhW for
 <you@example.com>; Tue, 01 Dec 2026 11:00:03 +0100
""" + OWN_HOP + MSG,
    "WEB.DE, result below the line": """Return-Path: <bounce@example.org>
Received: from mail.example.org ([203.0.113.5]) by mx-ha.web.de (mxweb011 [212.227.15.17]) with ESMTPS (Nemesis) id 1MSrvH-1nJ8 for <you@example.com>; Tue, 01 Dec 2026 11:00:03 +0100
Authentication-Results: web.de; dkim=pass header.i=@example.org
""" + OWN_HOP + MSG,
    "GMX to WEB.DE": """Return-Path: <no..one@gmx.net>
Authentication-Results: web.de; dkim=pass header.i=@gmx.net
Received: from mout.gmx.net ([212.227.17.20]) by mx-ha.web.de (mxweb011 [212.227.15.17]) with ESMTPS (Nemesis) id 1MSrvH-1nJ8 for <you@example.com>; Tue, 01 Dec 2026 11:00:03 +0100
Received: from client.hidden.invalid by mail.gmx.net (mrgmx104 [212.227.17.168]) with ESMTPSA (Nemesis) id 1MKKZ3-1l; Tue, 01 Dec 2026 11:00:02 +0100
From: Example Sender <no..one@gmx.net>
To: you@example.com
Subject: Hello
Date: Tue, 1 Dec 2026 11:00:00 +0100
Message-ID: <trinity-1234@msvc-mesg-gmx001>
""",
    "Yahoo": """X-Apparently-To: you@example.com; Tue, 01 Dec 2026 10:00:05 +0000
Return-Path: <bounce@example.org>
Received: from 127.0.0.1
 by atlas210.free.mail.bf1.yahoo.com pod-id atlas--production-bf1-1234.bf1.yahoo.com with HTTP; Tue, 1 Dec 2026 10:00:05 +0000
X-Originating-Ip: [203.0.113.5]
Received-SPF: pass (domain of example.org designates 203.0.113.5 as permitted sender)
Authentication-Results: atlas210.free.mail.bf1.yahoo.com;
 dkim=pass header.i=@example.org header.s=sel;
 spf=pass smtp.mailfrom=example.org;
 dmarc=pass(p=REJECT) header.from=example.org;
Received: from 203.0.113.5 (EHLO mail.example.org)
 by 10.253.62.80 with SMTPs
 (version=TLS1_2 cipher=TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256);
 Tue, 01 Dec 2026 10:00:05 +0000
""" + OWN_HOP + MSG,
    "iCloud": """Received: from mr85p00im-ztdg06021201.me.com (mr85p00im-ztdg06021201.me.com [17.58.23.189]) by ms-asmtp-me-1.example.internal (Postfix) with LMTP id 1; Tue, 1 Dec 2026 10:00:05 +0000 (UTC)
Received: from mail.example.org (mail.example.org [203.0.113.5])
\tby mr85p00im-zteg06023901.me.com (Postfix) with ESMTPS id 4T9xQ1
\tfor <you@example.com>; Tue, 1 Dec 2026 10:00:03 +0000 (UTC)
Authentication-Results: bimi.icloud.com; bimi=skipped reason="insufficient dmarc"
X-ARC-Info: policy=fail; arc=none
Authentication-Results: arc.icloud.com; arc=none
Authentication-Results: dmarc.icloud.com; dmarc=pass header.from=example.org
Authentication-Results: dkim-verifier.icloud.com; dkim=pass (2048-bit key) header.d=example.org header.i=@example.org header.b=AbCdEfGh
Authentication-Results: spf.icloud.com; spf=pass (spf.icloud.com: domain of bounce@example.org designates 203.0.113.5 as permitted sender) smtp.mailfrom=bounce@example.org
Received-SPF: pass (spf.icloud.com: domain of bounce@example.org designates 203.0.113.5 as permitted sender) receiver=spf.icloud.com; client-ip=203.0.113.5; helo=mail.example.org; envelope-from=bounce@example.org
""" + OWN_HOP + MSG,
    "iCloud, server without a domain": """Received: from mail.example.org (mail.example.org [203.0.113.5])
\tby p00-icloudmta-smtpin-us-west-3a-100-percent-6 (Postfix) with ESMTPS id 4T9xQ1
\tfor <you@example.com>; Tue, 1 Dec 2026 10:00:03 +0000 (UTC)
Authentication-Results: dmarc.icloud.com; dmarc=pass header.from=example.org
Authentication-Results: dkim-verifier.icloud.com; dkim=pass (2048-bit key) header.d=example.org header.i=@example.org header.b=AbCdEfGh
Authentication-Results: spf.icloud.com; spf=pass (spf.icloud.com: domain of bounce@example.org designates 203.0.113.5 as permitted sender) smtp.mailfrom=bounce@example.org
""" + OWN_HOP + MSG,
    "Proton Mail": """Return-Path: <bounce@example.org>
X-Original-To: you@example.com
Delivered-To: you@example.com
Received: from mail.example.org (mail.example.org [203.0.113.5]) (using TLSv1.3
 with cipher TLS_AES_256_GCM_SHA384 (256/256 bits)) (No client certificate
 requested) by mailin058.protonmail.ch (Postfix) with ESMTPS id 4T9xQ2 for
 <you@example.com>; Tue, 1 Dec 2026 10:00:03 +0000 (UTC)
Authentication-Results: mail.protonmail.ch; dmarc=pass (p=reject dis=none) header.from=example.org
Authentication-Results: mail.protonmail.ch; spf=pass smtp.mailfrom=example.org
Authentication-Results: mail.protonmail.ch; dkim=pass (2048-bit key) header.d=example.org header.i=@example.org header.b="AbCdEfGh"
""" + OWN_HOP + MSG,
    "Fastmail": """Received: from phl-mx-03.internal (phl-mx-03.internal [10.202.2.202])
\t by sloti49n5.phl.internal (Cyrus 3.13.0) with LMTPA;
\t Tue, 01 Dec 2026 05:00:05 -0500
Received: from phl-mx-03.internal (localhost [127.0.0.1])
\tby mailmx.phl.internal (Postfix) with ESMTP id 1A2B3; Tue, 1 Dec 2026 05:00:04 -0500 (EST)
ARC-Authentication-Results: i=1; mx3.messagingengine.com; x-csa=none; dkim=pass (2048-bit rsa key sha256) header.d=example.org header.i=@example.org header.b=AbCdEfGh; dmarc=pass policy.published-domain-policy=reject policy.applied-disposition=none header.from=example.org; spf=pass smtp.mailfrom=bounce@example.org smtp.helo=mail.example.org
Authentication-Results: mx3.messagingengine.com;
    dkim=pass (2048-bit rsa key sha256) header.d=example.org header.i=@example.org header.b=AbCdEfGh;
    dmarc=pass policy.published-domain-policy=reject header.from=example.org;
    spf=pass smtp.mailfrom=bounce@example.org smtp.helo=mail.example.org
Received-SPF: pass (example.org: Sender is authorized to use 'bounce@example.org' in 'mfrom' identity) receiver=phl-mx-03.internal; identity=mailfrom; envelope-from="bounce@example.org"; helo=mail.example.org; client-ip=203.0.113.5
Received: from mail.example.org (mail.example.org [203.0.113.5]) (using TLSv1.3) by mailmx.phl.internal (Postfix) with ESMTPS for <you@example.com>; Tue, 1 Dec 2026 05:00:03 -0500 (EST)
""" + OWN_HOP + MSG,
    "Zoho": """Delivered-To: you@example.com
Received-SPF: pass (zohomail.com: domain of example.org designates 203.0.113.5 as permitted sender) client-ip=203.0.113.5; envelope-from=bounce@example.org; helo=mail.example.org;
Authentication-Results: mx.zohomail.com; dkim=pass header.i=@example.org; spf=pass (zohomail.com: domain of example.org designates 203.0.113.5 as permitted sender) smtp.mailfrom=bounce@example.org; dmarc=pass(p=reject dis=none) header.from=example.org
Return-Path: <bounce@example.org>
Received: from mail.example.org (mail.example.org [203.0.113.5]) by mx.zohomail.com with SMTPS id 1764583203123456; Tue, 1 Dec 2026 02:00:03 -0800 (PST)
""" + OWN_HOP + MSG,
    "STRATO": """Return-Path: <bounce@example.org>
Authentication-Results: strato.com; dmarc=pass (p=REJECT sp=REJECT) header.from="example.org"; arc=none; dkim=pass header.d="example.org" header.s="sel" header.a="rsa-sha256"; spf=pass smtp.mailfrom="bounce@example.org"
Received: from mail.example.org ([203.0.113.5]) by smtpin.rzone.de (RZmta 52.1.0 OK) with ESMTPS id 1a2b3c for <you@example.com>; Tue, 1 Dec 2026 11:00:03 +0100 (CET)
""" + OWN_HOP + MSG,
    "Postfix, OpenDKIM and OpenDMARC": POSTFIX + """Authentication-Results: mx.example.com; dmarc=pass (p=reject dis=none) header.from=example.org
Authentication-Results: mx.example.com; spf=pass smtp.mailfrom=bounce@example.org
Authentication-Results: mx.example.com;
\tdkim=pass (2048-bit key; unprotected) header.d=example.org header.i=@example.org header.b="AbCdEfGh";
\tdkim-atps=neutral
""" + OWN_HOP + MSG,
    "Postfix with amavis": """Return-Path: <bounce@example.org>
Delivered-To: you@example.com
Received: from localhost (localhost [127.0.0.1])
\tby mail.example.com (Postfix) with ESMTP id 3F2A9
\tfor <you@example.com>; Tue,  1 Dec 2026 11:00:04 +0100 (CET)
Authentication-Results: mail.example.com (amavisd-new);
\tdkim=pass (2048-bit key) header.d=example.org
Received: from mail.example.com ([127.0.0.1])
\tby localhost (mail.example.com [127.0.0.1]) (amavisd-new, port 10024)
\twith ESMTP id QxYz for <you@example.com>; Tue,  1 Dec 2026 11:00:04 +0100 (CET)
""" + POSTFIX.split("Delivered-To: you@example.com\n")[1].replace("mx.example.com", "mail.example.com") + """Received-SPF: Pass (mailfrom) identity=mailfrom; client-ip=203.0.113.5; helo=mail.example.org; envelope-from=bounce@example.org; receiver=mail.example.com
""" + OWN_HOP + MSG,
    "Rspamd in a container": """Return-Path: <bounce@example.org>
Delivered-To: you@example.com
Received: from mail.example.com ([172.22.1.253])
\tby 1a2b3c4d5e6f with LMTP
\tid AbCdEfGh (envelope-from <bounce@example.org>)
\tfor <you@example.com>; Tue, 01 Dec 2026 11:00:04 +0100
""" + POSTFIX.split("Delivered-To: you@example.com\n")[1].replace("mx.example.com", "mail.example.com") + """Authentication-Results: mail.example.com;
\tdkim=pass header.d=example.org header.s=sel header.b=AbCdEfGh;
\tspf=pass (mail.example.com: domain of bounce@example.org designates 203.0.113.5 as permitted sender) smtp.mailfrom=bounce@example.org;
\tdmarc=pass (policy=reject) header.from=example.org
""" + OWN_HOP + MSG,
    "Exim": """Return-path: <bounce@example.org>
Envelope-to: you@example.com
Delivery-date: Tue, 01 Dec 2026 11:00:04 +0100
Received: from mail.example.org ([203.0.113.5])
\tby host7.example.com with esmtps  (TLS1.3) tls TLS_AES_256_GCM_SHA384
\t(Exim 4.98)
\t(envelope-from <bounce@example.org>)
\tid 1tHabc-0000000ABCD-1234
\tfor you@example.com;
\tTue, 01 Dec 2026 11:00:03 +0100
Received-SPF: pass (host7.example.com: domain of example.org designates 203.0.113.5 as permitted sender) client-ip=203.0.113.5; envelope-from=bounce@example.org; helo=mail.example.org;
Authentication-Results: host7.example.com;
\tdkim=pass header.d=example.org header.s=sel header.a=rsa-sha256 header.b=AbCdEfGh
""" + OWN_HOP + MSG,
    "mailbox.org, several names for one company": """Return-Path: <bounce@example.org>
Received: from director2.heinlein-hosting.de ([80.241.60.215]) (using TLSv1.3)
\tby dobby15b.heinlein-hosting.de with LMTPS id AbCd; Tue, 01 Dec 2026 11:00:05 +0100
Received: from mx2.mailbox.org ([80.241.60.215]) by director2.heinlein-hosting.de with LMTPS id AbCe; Tue, 01 Dec 2026 11:00:05 +0100
Received: from spamfilter03.heinlein-hosting.de (spamfilter03.heinlein-hosting.de [80.241.56.117]) by mx2.mailbox.org (Postfix) with ESMTPS id 4T9; Tue,  1 Dec 2026 11:00:04 +0100 (CET)
Received: from mx2.mailbox.org ([80.241.56.151]) by spamfilter03.heinlein-hosting.de (spamfilter03.heinlein-hosting.de [80.241.56.117]) (amavisd-new, port 10030) with ESMTP id Qx; Tue,  1 Dec 2026 11:00:04 +0100 (CET)
Authentication-Results: mx2.mailbox.org;
\tdkim=pass header.d=example.org header.s=sel header.b=AbCdEfGh;
\tspf=pass smtp.mailfrom=bounce@example.org;
\tdmarc=pass (policy=reject) header.from=example.org
Received: from mail.example.org (mail.example.org [203.0.113.5]) by mx2.mailbox.org (Postfix) with ESMTPS id 4T8 for <you@example.com>; Tue,  1 Dec 2026 11:00:03 +0100 (CET)
""" + OWN_HOP + MSG,
    "Company gateway in front of Exchange": """Received: from EX01.corp.example.com (10.1.1.1) by EX02.corp.example.com (10.1.1.2) with Microsoft SMTP Server (version=TLS1_2) id 15.1.2507.6 via Mailbox Transport; Tue, 1 Dec 2026 11:00:06 +0100
Received: from EX01.corp.example.com ([fe80::1c2b:3a4d%5]) by EX01.corp.example.com ([fe80::1c2b:3a4d%5]) with mapi id 15.01.2507.006; Tue, 1 Dec 2026 11:00:06 +0100
Received: from gateway.example.com (10.1.1.9) by EX01.corp.example.com (10.1.1.1) with Microsoft SMTP Server id 15.1.2507.6 via Frontend Transport; Tue, 1 Dec 2026 11:00:05 +0100
Authentication-Results: gateway.example.com; spf=Pass smtp.mailfrom=bounce@example.org; dkim=pass (signature verified) header.i=@example.org; dmarc=pass (p=reject dis=none) d=example.org
Received: from mail.example.org ([203.0.113.5]) by gateway.example.com with ESMTP/TLS/ECDHE-RSA-AES256-GCM-SHA384; 01 Dec 2026 11:00:03 +0100
""" + OWN_HOP + MSG,
    "Amazon WorkMail": """Return-Path: <bounce@example.org>
Received: from mail.example.org (mail.example.org [203.0.113.5])
 by inbound-smtp.eu-west-1.amazonaws.com with SMTP id abcdef
 for you@example.com;
 Tue, 01 Dec 2026 10:00:03 +0000 (UTC)
Received-SPF: pass (spfCheck: domain of example.org designates 203.0.113.5 as permitted sender) client-ip=203.0.113.5; envelope-from=bounce@example.org; helo=mail.example.org;
Authentication-Results: amazonses.com;
 spf=pass (spfCheck: domain of example.org designates 203.0.113.5 as permitted sender) client-ip=203.0.113.5; envelope-from=bounce@example.org; helo=mail.example.org;
 dkim=pass header.i=@example.org;
 dmarc=pass header.from=example.org;
""" + OWN_HOP + MSG,
    "Fetched with POP3": """Received: from pop.gmx.net [212.227.17.185]
\tby laptop with POP3 (fetchmail-6.4.39)
\tfor <you@localhost> (single-drop); Tue, 01 Dec 2026 11:05:00 +0100 (CET)
Received: from mail.example.org ([203.0.113.5]) by mx-ha.gmx.net (mxgmx016 [212.227.15.9]) with ESMTPS (Nemesis) id 1MS for <you@example.com>; Tue, 01 Dec 2026 11:00:03 +0100
Authentication-Results: gmx.net; dkim=pass header.i=@example.org
""" + OWN_HOP + MSG,
    "Two signatures, the sender's own second": POSTFIX + """Authentication-Results: mx.example.com; dkim=pass header.d=mailer.example header.s=a; dkim=pass header.d=example.org header.s=b; spf=pass smtp.mailfrom=bounce@example.org
""" + OWN_HOP + MSG,
    "Server name without a domain": """Received: from x.example (x.example [203.0.113.4]) by mx.example with ESMTPS; Tue, 01 Dec 2026 10:00:00 +0000
Authentication-Results: mx; spf=pass smtp.mailfrom=example.org; dkim=pass header.d=example.org; dmarc=pass header.from=example.org
""" + MSG,
    "Forwarded, the signature is still valid": """Return-Path: <SRS0=ab=cd=example.org=bounce@forward.example>
Received: from relay.forward.example (relay.forward.example [198.51.100.20]) by mx.example.com (Postfix) with ESMTPS id 4T9xS; Tue, 01 Dec 2026 10:00:08 +0000
Authentication-Results: mx.example.com; spf=pass smtp.mailfrom=forward.example; dkim=pass header.d=example.org; dmarc=pass (p=reject) header.from=example.org
Received: from mail.example.org (mail.example.org [203.0.113.5]) by relay.forward.example (Postfix) with ESMTPS id 4T9xT; Tue, 01 Dec 2026 10:00:03 +0000
Authentication-Results: relay.forward.example; spf=pass smtp.mailfrom=example.org; dkim=pass header.d=example.org
""" + OWN_HOP + MSG,
}

BAD = {
    # name: (verdict, header)
    "invented results, nothing from the own server": ("warn", EVIL + FORGED + FAKE),
    "invented results and an invented route": ("warn", EVIL + "Received: from mail.bank.example (mail.bank.example [198.51.100.9]) by mx.bank.example with ESMTPS id 1; Tue, 01 Dec 2026 10:00:02 +0000\n" + FORGED + FAKE),
    "invented results without a server name": ("warn", EVIL + "Authentication-Results: spf=pass smtp.mailfrom=bank.example; dkim=pass header.d=bank.example;dmarc=pass action=none header.from=bank.example\n" + FAKE),
    "invented Received-SPF": ("warn", EVIL + "Received-SPF: pass (mx.bank.example: domain of bank.example designates 203.0.113.66 as permitted sender) receiver=mx.bank.example; envelope-from=service@bank.example\n" + FAKE),
    "invented ARC result": ("warn", EVIL + "ARC-Authentication-Results: i=1; mx.bank.example; dkim=pass header.d=bank.example; dmarc=pass header.from=bank.example\n" + FAKE),
    "real failure above an invented pass": ("fail", EVIL + "Authentication-Results: mx.example.com; spf=fail smtp.mailfrom=bank.example; dmarc=fail (p=REJECT) header.from=bank.example\n" + FORGED + FAKE),
    "Microsoft 365: real failure above an invented pass": ("fail", """Received: from DB8PR03MB1234.eurprd03.prod.outlook.com (2603:10a6:10:1::24) by AS8PR03MB5678.eurprd03.prod.outlook.com with HTTPS; Tue, 1 Dec 2026 10:00:06 +0000
Authentication-Results: spf=fail (sender IP is 203.0.113.66) smtp.mailfrom=bank.example; dkim=none (message not signed) header.d=none;dmarc=fail action=oreject header.from=bank.example;compauth=fail reason=000
Received: from WIN-AB12CD (203.0.113.66) by DB5PEPF00014B9E.mail.protection.outlook.com (10.167.8.171) with Microsoft SMTP Server id 15.20.8230.7 via Frontend Transport; Tue, 1 Dec 2026 10:00:03 +0000
Authentication-Results: spf=pass smtp.mailfrom=bank.example; dkim=pass header.d=bank.example;dmarc=pass action=none header.from=bank.example
""" + FAKE),
    "Microsoft 365: invented line without a name, sender with IPv6": ("warn", """Received: from WIN-AB12CD (2001:db8::66) by DB5PEPF00014B9E.mail.protection.outlook.com (2603:10a6:18:3::1) with Microsoft SMTP Server id 15.20.8230.7 via Frontend Transport; Tue, 1 Dec 2026 10:00:03 +0000
Authentication-Results: spf=pass smtp.mailfrom=bank.example; dkim=pass header.d=bank.example;dmarc=pass action=none header.from=bank.example
""" + FAKE),
    "the sender calls itself like the recipient's server": ("warn", """Received: from mx.example.com ([203.0.113.66]) by mx.example.com with ESMTP id 1; Tue, 01 Dec 2026 10:00:03 +0000
""" + FORGED + FAKE),
    "the sender rents a server from the recipient's host": ("warn", """Received: from static.66.113.0.203.clients.host.example ([203.0.113.66]) by www123.host.example with ESMTP id 1; Tue, 01 Dec 2026 10:00:03 +0000
Received: from mail.bank.example (mail.bank.example [198.51.100.9]) by mx.bank.example with ESMTPS id 1; Tue, 01 Dec 2026 10:00:02 +0000
""" + FORGED + FAKE),
    "same provider, line written by the sender's mail program": ("warn", """Received: from mout.gmx.net ([212.227.17.20]) by mx-ha.gmx.net with ESMTPS (Nemesis) id 1MSrvH-1nJ8; Tue, 01 Dec 2026 11:00:03 +0100
Received: from [203.0.113.66] ([203.0.113.66]) by smtp.gmx.net (mrgmx104 [212.227.17.168]) with ESMTPSA (Nemesis) id 1MKKZ3; Tue, 01 Dec 2026 11:00:02 +0100
Authentication-Results: gmx.net; dkim=pass header.i=@bank.example; dmarc=pass header.from=bank.example
""" + FAKE),
    "Received lines missing": ("warn", FORGED + FAKE),
    "valid signature of somebody else": ("warn", EVIL + "Authentication-Results: mx.example.com; dkim=pass header.d=evil.example; spf=pass smtp.mailfrom=evil.example\n" + FAKE),
    "own SPF result for another domain, no return address": ("warn", EVIL.split("\n", 1)[1] + "Authentication-Results: mx.example.com; spf=pass smtp.mailfrom=evil.example\n" + FAKE),
    "address in the name": ("fail", POSTFIX.replace("example.org", "evil.example") + "Authentication-Results: mx.example.com; spf=pass smtp.mailfrom=evil.example; dkim=pass header.d=evil.example; dmarc=pass header.from=evil.example\nFrom: \"service@bank.example\" <x@evil.example>\nTo: you@example.com\nDate: Tue, 01 Dec 2026 10:00:00 +0000\n"),
    "no results at all": ("info", EVIL + FAKE),
}

CASES = [(n, "pass", h) for n, h in GOOD.items()] + [(n, v, h) for n, (v, h) in BAD.items()]
