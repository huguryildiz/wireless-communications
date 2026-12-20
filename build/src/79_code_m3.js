/* ==========================================================================
   Code for Module 3: programs in MATLAB and Python
   One entry a program, keyed by a short name. Each program draws a figure
   from the section and prints the numbers the section computes, with the
   same wording in both languages, so `out` is one text for both. MATLAB uses
   no toolbox; Python uses NumPy and Matplotlib only.
   `title`, `what` and `try` are student text and go through md(); the code
   is plain text. A section closes with a code page (`CODE_BANKS_M3`) that
   pages through its programs.
   verify/code_check.py runs every entry in both languages and compares what
   it prints with `out`.
   ========================================================================== */
const CODE_BANKS_M3 = {
  'm3-code-ber': ['ber-need', 'ber-fade', 'ber-outage'],
  'm3-code-div': ['div-space', 'div-gain', 'div-mrc']
};

const CODE_M3 = {

/* -------------------------------------------------------------- 3.1 ---- */
'ber-need': {
  title:'The SNR that QPSK and 16-QAM need',
  what:'In noise, QPSK has $P_b=Q(\\sqrt{2\\gamma_b})$ and 16-QAM has $P_b=\\tfrac34Q(a)+\\tfrac12Q(3a)-\\tfrac14Q(5a)$ with $a=\\sqrt{0.8\\gamma_b}$, where $Q(x)$ is the standard Gaussian tail $P(Z>x)$. The program finds the $\\gamma_b$ where each first meets $10^{-3}$ and prints the difference.',
  try:'Change the target to $10^{-5}$. Predict whether the difference grows or shrinks.',
  out:'QPSK   needs  6.79 dB\n16-QAM needs 10.52 dB\ndifference    3.73 dB',
  m:`% SNR per bit for a bit error rate of 1e-3 in noise: QPSK and 16-QAM
Q = @(z) 0.5*erfc(z/sqrt(2));        % Gaussian tail
d = 0:0.001:16;                      % SNR per bit (dB), fine grid
g = 10.^(d/10);                      % the same, linear
a = sqrt(0.8*g);                     % 16-QAM argument
Pq = Q(sqrt(2*g));                   % QPSK
P16 = 0.75*Q(a) + 0.5*Q(3*a) - 0.25*Q(5*a);   % 16-QAM with Gray labels
nq = d(find(Pq <= 1e-3, 1));         % first SNR that meets 1e-3
n16 = d(find(P16 <= 1e-3, 1));
fprintf('QPSK   needs %5.2f dB\\n', nq)
fprintf('16-QAM needs %5.2f dB\\n', n16)
fprintf('difference   %5.2f dB\\n', n16 - nq)

semilogy(d, Pq, d, P16, 'LineWidth', 1.5), hold on
yline(1e-3, '--'), hold off, grid on, ylim([1e-6 1])
legend('QPSK', '16-QAM'), xlabel('E_b/N_0 (dB)'), ylabel('P_b')`,
  py:`import numpy as np
import matplotlib.pyplot as plt
from math import erfc, sqrt

# SNR per bit for a bit error rate of 1e-3 in noise: QPSK and 16-QAM
Q = np.vectorize(lambda z: 0.5*erfc(z/sqrt(2)))   # Gaussian tail
d = np.arange(0, 16, 0.001)          # SNR per bit (dB), fine grid
g = 10**(d/10)                       # the same, linear
a = np.sqrt(0.8*g)                   # 16-QAM argument
Pq = Q(np.sqrt(2*g))                 # QPSK
P16 = 0.75*Q(a) + 0.5*Q(3*a) - 0.25*Q(5*a)   # 16-QAM with Gray labels
nq = d[np.argmax(Pq <= 1e-3)]        # first SNR that meets 1e-3
n16 = d[np.argmax(P16 <= 1e-3)]
print(f'QPSK   needs {nq:5.2f} dB')
print(f'16-QAM needs {n16:5.2f} dB')
print(f'difference   {n16 - nq:5.2f} dB')

plt.semilogy(d, Pq, d, P16, linewidth=1.5)
plt.axhline(1e-3, linestyle='--'); plt.ylim(1e-6, 1); plt.grid(True)
plt.legend(['QPSK', '16-QAM']); plt.xlabel(r'$E_b/N_0$ (dB)'); plt.ylabel(r'$P_b$')
plt.show()`},

'ber-fade': {
  title:'Does the link work in fading?',
  what:'A QPSK link has $15$ dB per bit and needs $10^{-3}$. In noise $P_b=Q(\\sqrt{2\\gamma_b})$, with $Q(x)$ the standard Gaussian tail $P(Z>x)$; in Rayleigh fading $\\bar P_b=\\tfrac12(1-\\mu)$ with $\\mu=\\sqrt{\\bar\\gamma_b/(1+\\bar\\gamma_b)}$. The program prints the SNR each channel needs and the margin of the link.',
  try:'Set the link to $25$ dB. Predict the sign of each margin.',
  out:'noise     needs  6.79 dB   margin at 15 dB = +8.21 dB\nRayleigh  needs 23.97 dB   margin at 15 dB = -8.97 dB',
  m:`% A QPSK link at 15 dB per bit with a target of 1e-3, in noise and in Rayleigh fading
Q = @(z) 0.5*erfc(z/sqrt(2));        % Gaussian tail
d = 0:0.001:40;  g = 10.^(d/10);     % average SNR per bit (dB, linear)
link = 15;                           % the link's average SNR per bit (dB)
Pn = Q(sqrt(2*g));                   % noise only
Pr = 0.5*(1 - sqrt(g./(1 + g)));     % average over Rayleigh fades
nn = d(find(Pn <= 1e-3, 1));         % first SNR that meets 1e-3 in noise
mu = 1 - 2*1e-3;                     % Rayleigh: invert 0.5*(1 - mu) = 1e-3
nr = 10*log10(mu^2/(1 - mu^2));
fprintf('noise     needs %5.2f dB   margin at %d dB = %+5.2f dB\\n', nn, link, link - nn)
fprintf('Rayleigh  needs %5.2f dB   margin at %d dB = %+5.2f dB\\n', nr, link, link - nr)

semilogy(d, Pn, d, Pr, 'LineWidth', 1.5), hold on
yline(1e-3, '--'), xline(link, ':'), hold off, grid on, ylim([1e-6 1])
legend('noise', 'Rayleigh'), xlabel('average \\gamma_b (dB)'), ylabel('P_b')`,
  py:`import numpy as np
import matplotlib.pyplot as plt
from math import erfc, sqrt

# A QPSK link at 15 dB per bit with a target of 1e-3, in noise and in Rayleigh fading
Q = np.vectorize(lambda z: 0.5*erfc(z/sqrt(2)))   # Gaussian tail
d = np.arange(0, 40, 0.001); g = 10**(d/10)   # average SNR per bit (dB, linear)
link = 15                            # the link's average SNR per bit (dB)
Pn = Q(np.sqrt(2*g))                 # noise only
Pr = 0.5*(1 - np.sqrt(g/(1 + g)))    # average over Rayleigh fades
nn = d[np.argmax(Pn <= 1e-3)]        # first SNR that meets 1e-3 in noise
mu = 1 - 2*1e-3                      # Rayleigh: invert 0.5*(1 - mu) = 1e-3
nr = 10*np.log10(mu**2/(1 - mu**2))
print(f'noise     needs {nn:5.2f} dB   margin at {link} dB = {link - nn:+5.2f} dB')
print(f'Rayleigh  needs {nr:5.2f} dB   margin at {link} dB = {link - nr:+5.2f} dB')

plt.semilogy(d, Pn, d, Pr, linewidth=1.5)
plt.axhline(1e-3, linestyle='--'); plt.axvline(link, linestyle=':')
plt.ylim(1e-6, 1); plt.legend(['noise', 'Rayleigh']); plt.grid(True)
plt.xlabel(r'average $\\gamma_b$ (dB)'); plt.ylabel(r'$P_b$')
plt.show()`},

'ber-outage': {
  title:'Outage and the gap above the threshold',
  what:'In Rayleigh fading the outage is $P_{\\text{out}}=1-e^{-\\gamma_0/\\bar\\gamma}$, so it depends only on the gap $\\bar\\gamma-\\gamma_0$ in dB. The program prints the outage for four gaps and the gap that a $1\\%$ outage needs.',
  try:'Set the target outage to $0.1\\%$. Predict the gap before you run it.',
  out:'gap = 10 dB   outage =  9.52 %\ngap = 15 dB   outage =  3.11 %\ngap = 20 dB   outage =  1.00 %\ngap = 30 dB   outage =  0.10 %\noutage 1 % needs a gap of 19.98 dB\nthreshold 10 dB: average SNR = 29.98 dB',
  m:`% Rayleigh outage P(gamma < gamma0) = 1 - exp(-gamma0/avg) depends only on the gap in dB
for gap = [10 15 20 30]              % average SNR minus threshold (dB)
    Pout = 1 - exp(-10^(-gap/10));
    fprintf('gap = %2d dB   outage = %5.2f %%\\n', gap, 100*Pout)
end
P = 0.01;                            % target outage
gap = -10*log10(-log(1 - P));        % the gap that gives it (dB)
fprintf('outage %g %% needs a gap of %.2f dB\\n', 100*P, gap)
fprintf('threshold 10 dB: average SNR = %.2f dB\\n', 10 + gap)

x = linspace(0, 40, 401);            % gap (dB)
semilogy(x, 1 - exp(-10.^(-x/10)), 'LineWidth', 1.5), hold on
semilogy(x, 10.^(-x/10), '--')       % one decade per 10 dB
hold off, grid on
xlabel('average SNR minus threshold (dB)'), ylabel('P_{out}')`,
  py:`import numpy as np
import matplotlib.pyplot as plt
from math import exp, log, log10

# Rayleigh outage P(gamma < gamma0) = 1 - exp(-gamma0/avg) depends only on the gap in dB
for gap in [10, 15, 20, 30]:         # average SNR minus threshold (dB)
    Pout = 1 - exp(-10**(-gap/10))
    print(f'gap = {gap:2d} dB   outage = {100*Pout:5.2f} %')
P = 0.01                             # target outage
gap = -10*log10(-log(1 - P))         # the gap that gives it (dB)
print(f'outage {100*P:g} % needs a gap of {gap:.2f} dB')
print(f'threshold 10 dB: average SNR = {10 + gap:.2f} dB')

x = np.linspace(0, 40, 401)          # gap (dB)
plt.semilogy(x, 1 - np.exp(-10**(-x/10)), linewidth=1.5)
plt.semilogy(x, 10**(-x/10), '--')   # one decade per 10 dB
plt.xlabel('average SNR minus threshold (dB)'); plt.ylabel(r'$P_{\\mathrm{out}}$')
plt.grid(True, which='both')
plt.show()`},

/* -------------------------------------------------------------- 3.2 ---- */
'div-space': {
  title:'Antennas on a phone and a repeat in time',
  what:'When the scattering arrives equally from all directions, two antennas $\\lambda/2$ apart have a fading correlation of only $J_0(\\pi)=-0.30$. The program checks $\\lambda/2$ against a $15$ cm phone at three carriers, then prints the Doppler shift $f_D=v/\\lambda$ of a walker at $900$ MHz, the coherence time $T_c\\approx1/f_D$ and the correlation $J_0(2\\pi f_D\\tau)$ at $\\tau=T_c$.',
  try:'Set the speed to $50$ km/h. Predict how $T_c$ changes.',
  out:'f = 0.9 GHz   lambda/2 = 16.7 cm   fits: no\nf = 2.0 GHz   lambda/2 =  7.5 cm   fits: yes\nf = 3.5 GHz   lambda/2 =  4.3 cm   fits: yes\nfD = 4.17 Hz   Tc = 0.24 s\ncorrelation at Tc = 0.22',
  m:`% Space diversity on a 15 cm phone, then time diversity for a walker at 900 MHz
c = 3e8;  L = 15;                    % speed of light (m/s), phone length (cm)
yn = {'no', 'yes'};            % answer for each carrier
for f = [0.9e9 2e9 3.5e9]
    half = 100*c/f/2;                % half a wavelength (cm)
    fprintf('f = %3.1f GHz   lambda/2 = %4.1f cm   fits: %s\\n', ...
            f/1e9, half, yn{(half <= L) + 1})
end

fD = (5/3.6)/(c/0.9e9);              % Doppler shift: speed / wavelength (Hz)
J0 = @(x) besselj(0, x);             % correlation of the fading against delay
fprintf('fD = %.2f Hz   Tc = %.2f s\\n', fD, 1/fD)
fprintf('correlation at Tc = %.2f\\n', J0(2*pi))     % tau = Tc = 1/fD

tau = linspace(0, 0.6, 301);         % delay between the two copies (s)
plot(tau, J0(2*pi*fD*tau), 'LineWidth', 1.5), hold on
xline(1/fD, '--'), yline(0, ':'), hold off, grid on
xlabel('delay \\tau (s)'), ylabel('correlation J_0(2\\pi f_D \\tau)')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# Space diversity on a 15 cm phone, then time diversity for a walker at 900 MHz
c, L = 3e8, 15                       # speed of light (m/s), phone length (cm)
for f in [0.9e9, 2e9, 3.5e9]:
    half = 100*c/f/2                 # half a wavelength (cm)
    fits = 'yes' if half <= L else 'no'
    print(f'f = {f/1e9:3.1f} GHz   lambda/2 = {half:4.1f} cm   fits: {fits}')

fD = (5/3.6)/(c/0.9e9)               # Doppler shift: speed / wavelength (Hz)
th = (np.arange(2000) + 0.5)*np.pi/2000   # midpoints on [0, pi]
J0 = lambda x: np.cos(np.outer(x, np.sin(th))).mean(axis=1)   # Bessel J0
print(f'fD = {fD:.2f} Hz   Tc = {1/fD:.2f} s')
print(f'correlation at Tc = {J0([2*np.pi])[0]:.2f}')

tau = np.linspace(0, 0.6, 301)       # delay between the two copies (s)
plt.plot(tau, J0(2*np.pi*fD*tau), linewidth=1.5)
plt.axvline(1/fD, linestyle='--'); plt.axhline(0, linestyle=':'); plt.grid(True)
plt.xlabel(r'delay $\\tau$ (s)'); plt.ylabel(r'correlation $J_0(2\\pi f_D\\tau)$')
plt.show()`},

'div-gain': {
  title:'Three combiners: mean SNR and outage',
  what:'Over $N$ independent Rayleigh branches of mean $\\bar\\gamma$, the mean output SNR is $\\bar\\gamma\\sum_{k=1}^N 1/k$ for selection, $\\bar\\gamma[1+(N-1)\\pi/4]$ for equal gain and $N\\bar\\gamma$ for maximal ratio. Selection is in outage only when every branch is, so $P_{\\text{out}}=(1-e^{-\\gamma_0/\\bar\\gamma})^N$. The program prints the gains in dB and the outage at a $10$ dB gap.',
  try:'Add $N=3$ to the list. Predict whether equal gain with three branches beats maximal ratio with two.',
  out:'N = 1   SC 0.00   EGC 0.00   MRC 0.00   outage 9.5163 %\nN = 2   SC 1.76   EGC 2.52   MRC 3.01   outage 0.9056 %\nN = 4   SC 3.19   EGC 5.26   MRC 6.02   outage 0.0082 %',
  m:`% Mean output SNR of three combiners over N independent Rayleigh branches, in dB
Ns = [1 2 4];                        % numbers of branches
for N = Ns
    sc = sum(1./(1:N));              % selection: 1 + 1/2 + ... + 1/N
    egc = 1 + (N - 1)*pi/4;          % equal gain
    out = (1 - exp(-0.1))^N;         % selection outage at a 10 dB gap
    fprintf('N = %d   SC %.2f   EGC %.2f   MRC %.2f   outage %.4f %%\\n', ...
            N, 10*log10(sc), 10*log10(egc), 10*log10(N), 100*out)
end

x = linspace(0, 40, 401);            % average SNR minus threshold (dB)
for N = Ns
    semilogy(x, (1 - exp(-10.^(-x/10))).^N, 'LineWidth', 1.5), hold on
end
hold off, grid on, ylim([1e-8 1]), legend("N = " + Ns)
xlabel('average SNR minus threshold (dB)'), ylabel('selection outage')`,
  py:`import numpy as np
import matplotlib.pyplot as plt
from math import exp, log10, pi

# Mean output SNR of three combiners over N independent Rayleigh branches, in dB
Ns = [1, 2, 4]                       # numbers of branches
for N in Ns:
    sc = sum(1/k for k in range(1, N + 1))   # selection: 1 + 1/2 + ... + 1/N
    egc = 1 + (N - 1)*pi/4           # equal gain
    out = (1 - exp(-0.1))**N         # selection outage at a 10 dB gap
    print(f'N = {N}   SC {10*log10(sc):.2f}   EGC {10*log10(egc):.2f}   '
          f'MRC {10*log10(N):.2f}   outage {100*out:.4f} %')

x = np.linspace(0, 40, 401)          # average SNR minus threshold (dB)
for N in Ns:
    plt.semilogy(x, (1 - np.exp(-10**(-x/10)))**N, linewidth=1.5, label=f'N = {N}')
plt.ylim(1e-8, 1); plt.legend(); plt.grid(True, which='both')
plt.xlabel('average SNR minus threshold (dB)'); plt.ylabel('selection outage')
plt.show()`},

'div-mrc': {
  title:'Maximal-ratio combining and the range',
  what:'BPSK with $N$-branch maximal-ratio combining has $\\bar P_b=\\big(\\frac{1-\\mu}{2}\\big)^N\\sum_{k=0}^{N-1}\\binom{N-1+k}{k}\\big(\\frac{1+\\mu}{2}\\big)^k$ with $\\mu=\\sqrt{\\bar\\gamma_b/(1+\\bar\\gamma_b)}$. The program prints the SNR each $N$ needs for $10^{-3}$, the dB each doubling saves, and the range factor $10^{\\Delta/(10n)}$ that the second antenna buys with a path-loss exponent $n=3$.',
  try:'Change the exponent to $4$. Predict the new range factor.',
  out:'N = 1   needs  24.0 dB\nN = 2   needs  11.1 dB\nN = 4   needs   4.0 dB\nN = 8   needs  -0.7 dB\nsaved by each doubling: 12.87 7.06 4.74 dB\nrange with 2 branches, exponent 3: x 2.69',
  m:`% BPSK with N-branch maximal-ratio combining in independent Rayleigh fading
d = -5:0.001:30;                     % SNR per bit and per branch (dB)
mu = sqrt(1./(1 + 10.^(-d/10)));    % sqrt(g/(1+g)) with g = 10^(d/10)
n = 3;                               % path-loss exponent
Ns = [1 2 4 8];  need = zeros(size(Ns));
for i = 1:numel(Ns)
    N = Ns(i);  S = 0;
    for k = 0:N-1
        S = S + nchoosek(N-1+k, k)*((1 + mu)/2).^k;
    end
    P = ((1 - mu)/2).^N .* S;        % closed-form average BER
    need(i) = d(find(P <= 1e-3, 1)); % SNR that meets 1e-3
    fprintf('N = %d   needs %5.1f dB\\n', N, need(i))
    semilogy(d, P, 'LineWidth', 1.5), hold on
end
fprintf('saved by each doubling: %.2f %.2f %.2f dB\\n', -diff(need))
R = 10^((need(1) - need(2))/(10*n));  % range factor of the second branch
fprintf('range with 2 branches, exponent %d: x %.2f\\n', n, R)
hold off, grid on, ylim([1e-6 1]), legend('N = 1', 'N = 2', 'N = 4', 'N = 8')
xlabel('\\gamma_b per branch (dB)'), ylabel('P_b')`,
  py:`import numpy as np
import matplotlib.pyplot as plt
from math import comb

# BPSK with N-branch maximal-ratio combining in independent Rayleigh fading
d = np.arange(-5, 30, 0.001)         # SNR per bit and per branch (dB)
mu = np.sqrt(1/(1 + 10**(-d/10)))    # sqrt(g/(1+g)) with g = 10^(d/10)
n = 3                                # path-loss exponent
need = []
for N in [1, 2, 4, 8]:
    S = sum(comb(N-1+k, k)*((1 + mu)/2)**k for k in range(N))
    P = ((1 - mu)/2)**N * S          # closed-form average BER
    need.append(d[np.argmax(P <= 1e-3)])   # SNR that meets 1e-3
    print(f'N = {N}   needs {need[-1]:5.1f} dB')
    plt.semilogy(d, P, linewidth=1.5, label=f'N = {N}')
s = -np.diff(need)
print(f'saved by each doubling: {s[0]:.2f} {s[1]:.2f} {s[2]:.2f} dB')
print(f'range with 2 branches, exponent {n}: x {10**((need[0] - need[1])/(10*n)):.2f}')
plt.ylim(1e-6, 1); plt.legend(); plt.grid(True)
plt.xlabel(r'$\\gamma_b$ per branch (dB)'); plt.ylabel(r'$P_b$')
plt.show()`}

};
