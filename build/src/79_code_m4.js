/* ==========================================================================
   Code for Module 4: programs in MATLAB and Python
   One entry a program, keyed by a short name. Each program draws a figure
   from the section and prints the numbers the section computes, with the
   same wording in both languages, so `out` is one text for both. MATLAB uses
   no toolbox; Python uses NumPy and Matplotlib only (and math.erfc). No
   program draws a random number: the symbols are written out in the code.
   `title`, `what` and `try` are student text and go through md(); the code
   is plain text. A section closes with a code page (`CODE_BANKS_M4`) that
   pages through its programs.
   verify/code_check.py runs every entry in both languages and compares what
   it prints with `out`.
   ========================================================================== */
const CODE_BANKS_M4 = {
  'm4-code-eq':   ['eq-eye', 'eq-ber', 'eq-zf'],
  'm4-code-ofdm': ['of-wifi', 'of-cp', 'of-nr']
};

const CODE_M4 = {
/* -------------------------------------------------------------- 4.1 ---- */
'eq-eye': {
  title:'The eye opening of a channel',
  what:'The eye opening of a channel with taps $h_k$ is the main tap minus the sum of the other tap sizes, or $0$ if negative. The program scales $(0.5,\\,1,\\,0.4)$ to unit energy and prints the opening and its share of the main tap.',
  try:'Set the taps to $(0.5,\\,1,\\,0.5)$. Predict the opening.',
  out:'h = 0.421 0.842 0.337\nmain tap 0.842   other taps 0.758\nopening = 0.084   relative = 0.10',
  m:`% Eye opening of a channel: the main tap minus the sum of the other taps
h = [0.5 1 0.4];  h = h/norm(h);     % channel taps, scaled to unit energy
hD = max(abs(h));                    % main tap
side = sum(abs(h)) - hD;             % worst-case interference
op = max(0, hD - side);              % eye opening (0 when the eye is closed)
fprintf('h =%s\\n', sprintf(' %.3f', h))
fprintf('main tap %.3f   other taps %.3f\\n', hD, side)
fprintf('opening = %.3f   relative = %.2f\\n', op, op/hD)

stem(0:numel(h)-1, h, 'filled'), hold on
yline(side, '--'), hold off, grid on     % interference the main tap must beat
xticks(0:numel(h)-1)
xlabel('tap k'), ylabel('h_k')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# Eye opening of a channel: the main tap minus the sum of the other taps
h = np.array([0.5, 1, 0.4]); h = h / np.linalg.norm(h)   # taps, scaled to unit energy
hD = np.abs(h).max()                 # main tap
side = np.abs(h).sum() - hD          # worst-case interference
op = max(0, hD - side)               # eye opening (0 when the eye is closed)
print('h =' + ''.join(f' {v:.3f}' for v in h))
print(f'main tap {hD:.3f}   other taps {side:.3f}')
print(f'opening = {op:.3f}   relative = {op/hD:.2f}')

plt.stem(range(len(h)), h)
plt.axhline(side, linestyle='--')    # interference the main tap must beat
plt.xticks(range(len(h)))
plt.xlabel('tap $k$'); plt.ylabel('$h_k$')
plt.grid(True)
plt.show()`},

'eq-ber': {
  title:'The error rate with ISI',
  what:'BPSK with taps $h$ and noise standard deviation $\\sigma$ has four noise-free samples $y$ for $a_n=+1$, one for each pair of earlier symbols. The program averages the standard Gaussian tail $Q(y/\\sigma)$ over the four equally likely patterns to get $P_b$.',
  try:'Set $\\sigma=0.1$. Predict whether $P_b$ falls by a factor of $10$.',
  out:'y = 1.9 1.3 0.7 0.1\nworst case y = 0.1   Q(0.5) = 0.309\nPb = 7.72e-02   ignoring the ISI: Q(h0/sigma) = 2.87e-07',
  m:`% BPSK error rate with ISI: average of Q(y/sigma) over the sign patterns of the echoes
h = [1 0.6 0.3];  sigma = 0.2;       % channel taps and noise standard deviation
Q = @(x) 0.5*erfc(x/sqrt(2));        % the standard Gaussian tail
S = [1 1; 1 -1; -1 1; -1 -1];        % signs of the two earlier symbols
y = h(1) + S*h(2:3)';                % sample for a_n = +1, one value a pattern
Pb = mean(Q(y/sigma));               % average over the patterns
fprintf('y =%s\\n', sprintf(' %.1f', y))
fprintf('worst case y = %.1f   Q(%.1f) = %.3f\\n', min(y), min(y)/sigma, Q(min(y)/sigma))
fprintf('Pb = %.2e   ignoring the ISI: Q(h0/sigma) = %.2e\\n', Pb, Q(h(1)/sigma))

bar(y), hold on, yline(0), hold off, grid on   % decision threshold at 0
sg = '+-';
lab = arrayfun(@(i) sg((S(i,:) < 0) + 1), 1:numel(y), 'UniformOutput', false);
set(gca, 'XTick', 1:numel(y), 'XTickLabel', lab)
xlabel('signs of (a_{n-1}, a_{n-2})'), ylabel('sample y')`,
  py:`import numpy as np
import matplotlib.pyplot as plt
from math import erfc

# BPSK error rate with ISI: average of Q(y/sigma) over the sign patterns of the echoes
h = np.array([1, 0.6, 0.3]); sigma = 0.2   # channel taps and noise standard deviation
Q = lambda x: 0.5 * erfc(x / np.sqrt(2))   # the standard Gaussian tail
S = np.array([[1, 1], [1, -1], [-1, 1], [-1, -1]])   # signs of the two earlier symbols
y = h[0] + S @ h[1:]                 # sample for a_n = +1, one value a pattern
Pb = np.mean([Q(v / sigma) for v in y])   # average over the patterns
print('y =' + ''.join(f' {v:.1f}' for v in y))
print(f'worst case y = {y.min():.1f}   Q({y.min()/sigma:.1f}) = {Q(y.min()/sigma):.3f}')
print(f'Pb = {Pb:.2e}   ignoring the ISI: Q(h0/sigma) = {Q(h[0]/sigma):.2e}')

plt.bar(range(1, len(y) + 1), y)
plt.axhline(0, color='k', linewidth=0.8)   # decision threshold at 0
plt.xticks(range(1, len(y) + 1), [''.join('+-'[int(s < 0)] for s in r) for r in S])
plt.xlabel(r'signs of $(a_{n-1}, a_{n-2})$'); plt.ylabel('sample $y$')
plt.grid(True)
plt.show()`},

'eq-zf': {
  title:'Zero-forcing and MMSE taps',
  what:'A $31$-tap equalizer $g$ for the channel $h$ comes from the normal equations, with a noise term for MMSE and none for zero-forcing (ZF). The program prints the noise power gain $\\sum_i g_i^2$ and the relative eye opening of $g*h$.',
  try:'Add $5$ dB to the SNR list. Predict whether the noise power gain falls below $2$ dB.',
  out:'ZF         noise gain = 12.2 dB   opening = 1.00\nMMSE 20 dB noise gain =  9.5 dB   opening = 0.62\nMMSE 10 dB noise gain =  2.8 dB   opening = 0.14',
  m:`% 31-tap equalizers for the three-tap channel: (H H' + s2 I) g = H e_D, with
% s2 = 0 for zero-forcing and s2 = 1/(2 SNR) for MMSE
h = [0.5 1 0.4];  h = h/norm(h);     % channel taps, unit energy
L = 31;  M = numel(h);  D = floor((L+M-1)/2);   % equalizer taps, decision delay
H = zeros(L, L+M-1);
for i = 1:L, H(i, i:i+M-1) = h; end  % row i is h shifted by i-1
e = zeros(L+M-1, 1);  e(D+1) = 1;    % the spike that g*h should be
w = linspace(0, pi, 257);            % frequency (rad per sample)
for snr = [Inf 20 10]                % SNR (dB); Inf means no noise term
    s2 = 1/(2*10^(snr/10));          % noise variance per sample
    g = (H*H' + (s2 + 1e-12)*eye(L)) \\ (H*e);   % equalizer taps
    c = conv(g, h);                  % combined response
    op = max(0, 1 - (sum(abs(c)) - abs(c(D+1)))/abs(c(D+1)));   % eye opening
    name = 'ZF';  if ~isinf(snr), name = sprintf('MMSE %g dB', snr); end
    fprintf('%-10s noise gain = %4.1f dB   opening = %.2f\\n', name, 10*log10(g'*g), op)
    G = fft(g, 512);                 % gain of the equalizer
    plot(w, 20*log10(abs(G(1:257))), 'LineWidth', 1.5, 'DisplayName', name), hold on
end
hold off, grid on, legend, xlabel('\\omega (rad)'), ylabel('|G| (dB)')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# 31-tap equalizers for the three-tap channel: (H H' + s2 I) g = H e_D, with
# s2 = 0 for zero-forcing and s2 = 1/(2 SNR) for MMSE
h = np.array([0.5, 1, 0.4]); h = h / np.linalg.norm(h)   # taps, unit energy
L, M = 31, len(h); D = (L + M - 1) // 2    # equalizer taps, decision delay
H = np.array([np.r_[np.zeros(i), h, np.zeros(L-1-i)] for i in range(L)])  # shifts of h
e = np.zeros(L + M - 1); e[D] = 1    # the spike that g*h should be
for snr in [np.inf, 20, 10]:         # SNR (dB); inf means no noise term
    s2 = 1 / (2 * 10**(snr/10))      # noise variance per sample
    g = np.linalg.solve(H @ H.T + (s2 + 1e-12) * np.eye(L), H @ e)   # taps
    c = np.convolve(g, h)            # combined response
    op = max(0, 1 - (np.abs(c).sum() - abs(c[D])) / abs(c[D]))   # eye opening
    name = 'ZF' if np.isinf(snr) else f'MMSE {snr:g} dB'
    print(f'{name:<10s} noise gain = {10*np.log10(g @ g):4.1f} dB   opening = {op:.2f}')
    G = np.fft.fft(g, 512)[:257]     # gain of the equalizer, 0 to pi
    plt.plot(np.linspace(0, np.pi, 257), 20*np.log10(np.abs(G)), label=name)
plt.grid(True); plt.legend()
plt.xlabel(r'$\\omega$ (rad)'); plt.ylabel(r'$|G|$ (dB)')
plt.show()`},

/* -------------------------------------------------------------- 4.2 ---- */
'of-wifi': {
  title:'A Wi-Fi OFDM symbol and its rate',
  what:'A $20$ MHz Wi-Fi channel uses a $64$-point FFT, so the subcarrier spacing is $\\Delta f=B/N$, and a guard interval $T_g$. The program prints the symbol time and the data rate of four modulations.',
  try:'Set the guard interval to $0.4\\;\\mu$s. Predict the rate of $64$-QAM.',
  out:'df = 312.5 kHz   T = 3.2 us   Ts = 4.0 us   guard = 20 %\n52 carriers fill 16.25 MHz\nBPSK       R =   6.0 Mb/s\nQPSK       R =  12.0 Mb/s\n16-QAM     R =  24.0 Mb/s\n64-QAM     R =  54.0 Mb/s',
  m:`% A 20 MHz Wi-Fi channel: 64-point FFT, 0.8 us guard, 48 data + 4 pilot carriers
B = 20e6;  N = 64;  Tg = 0.8e-6;     % bandwidth, FFT size, guard interval
Nd = 48;  Np = 4;                    % data and pilot subcarriers
df = B/N;                            % subcarrier spacing (Hz)
T = 1/df;                            % useful symbol time (s)
Ts = T + Tg;                         % symbol time with the guard interval (s)
fprintf('df = %.1f kHz   T = %.1f us   Ts = %.1f us   guard = %.0f %%\\n', ...
        df/1e3, 1e6*T, 1e6*Ts, 100*Tg/Ts)
fprintf('%d carriers fill %.2f MHz\\n', Nd+Np, (Nd+Np)*df/1e6)
name = {'BPSK', 'QPSK', '16-QAM', '64-QAM'};
bits = [1 2 4 6];  code = [1/2 1/2 1/2 3/4];   % bits a symbol, code rate
R = Nd*bits.*code/Ts;                % data rate (bit/s)
for k = 1:numel(R)
    fprintf('%-8s   R = %5.1f Mb/s\\n', name{k}, R(k)/1e6)
end

bar(R/1e6), grid on, set(gca, 'XTick', 1:numel(R), 'XTickLabel', name)
ylabel('R (Mb/s)')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# A 20 MHz Wi-Fi channel: 64-point FFT, 0.8 us guard, 48 data + 4 pilot carriers
B, N, Tg = 20e6, 64, 0.8e-6          # bandwidth, FFT size, guard interval
Nd, Np = 48, 4                       # data and pilot subcarriers
df = B / N                           # subcarrier spacing (Hz)
T = 1 / df                           # useful symbol time (s)
Ts = T + Tg                          # symbol time with the guard interval (s)
print(f'df = {df/1e3:.1f} kHz   T = {1e6*T:.1f} us   Ts = {1e6*Ts:.1f} us   '
      f'guard = {100*Tg/Ts:.0f} %')
print(f'{Nd+Np} carriers fill {(Nd+Np)*df/1e6:.2f} MHz')
name = ['BPSK', 'QPSK', '16-QAM', '64-QAM']
bits = np.array([1, 2, 4, 6]); code = np.array([1/2, 1/2, 1/2, 3/4])   # bits, code rate
R = Nd * bits * code / Ts            # data rate (bit/s)
for k in range(len(R)):
    print(f'{name[k]:<8s}   R = {R[k]/1e6:5.1f} Mb/s')

plt.bar(range(len(R)), R/1e6); plt.grid(True)
plt.xticks(range(len(R)), name); plt.ylabel('$R$ (Mb/s)')
plt.show()`},

'of-cp': {
  title:'The prefix and the one-tap equalizer',
  what:'Each of $N=64$ subcarriers carries one QPSK symbol, and a prefix of $N_{cp}$ samples copies the end of the symbol. The channel has taps at $0$, $3$ and $7$ samples, and the program prints the largest error after dividing each subcarrier by its gain $H[k]$.',
  try:'Put $N_{cp}=10$ and $N_{cp}=5$ in the prefix list. Predict which of the two gives an exact result.',
  out:'prefix = 16   largest error = exact\nprefix =  7   largest error = exact\nprefix =  6   largest error = 0.66\nprefix =  2   largest error = 0.90',
  m:`% OFDM with a cyclic prefix: N subcarriers through a channel with taps at 0, 3 and 7
N = 64;  k = 0:N-1;                  % number of subcarriers, their indices
p = mod(floor((5*k.^2 + 3*k)/7), 4); % a QPSK phase index on each carrier
X = exp(1j*(pi/4 + pi/2*p));         % one QPSK symbol on each carrier
h = zeros(1, 8);  h([1 4 8]) = [1 0.6 0.3];   % taps at 0, 3 and 7 samples
Hk = fft(h, N);                      % channel gain of each subcarrier
x = ifft(X);                         % time samples of the symbol
for Ncp = [16 7 6 2]                  % prefix lengths (samples)
    tx = [x(end-Ncp+1:end) x];        % prefix: copy of the last Ncp samples
    y = conv(tx, h);  y = y(Ncp+1:Ncp+N);   % channel, then drop the prefix
    Xh = fft(y)./Hk;                 % one-tap equalizer: divide by H[k]
    err = max(abs(Xh - X));
    txt = sprintf('%.2f', err);
    if err < 1e-9, txt = 'exact'; end
    fprintf('prefix = %2d   largest error = %s\\n', Ncp, txt)
end
plot(Xh, '.'), axis equal, grid on   % equalized points for the last prefix
xlabel('real'), ylabel('imag'), title(sprintf('prefix = %d', Ncp))`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# OFDM with a cyclic prefix: N subcarriers through a channel with taps at 0, 3 and 7
N = 64; k = np.arange(N)             # number of subcarriers, their indices
p = ((5*k**2 + 3*k) // 7) % 4        # a QPSK phase index on each carrier
X = np.exp(1j*(np.pi/4 + np.pi/2*p)) # one QPSK symbol on each carrier
h = np.zeros(8); h[[0, 3, 7]] = [1, 0.6, 0.3]   # taps at 0, 3 and 7 samples
Hk = np.fft.fft(h, N)                # channel gain of each subcarrier
x = np.fft.ifft(X)                   # time samples of the symbol
for Ncp in [16, 7, 6, 2]:             # prefix lengths (samples)
    tx = np.concatenate([x[-Ncp:], x])     # prefix: copy of the last Ncp samples
    y = np.convolve(tx, h)[Ncp:Ncp+N]  # channel, then drop the prefix
    Xh = np.fft.fft(y) / Hk          # one-tap equalizer: divide by H[k]
    err = np.abs(Xh - X).max()
    txt = 'exact' if err < 1e-9 else f'{err:.2f}'
    print(f'prefix = {Ncp:2d}   largest error = {txt}')
plt.plot(Xh.real, Xh.imag, '.')      # equalized points for the last prefix
plt.axis('equal'); plt.grid(True)
plt.xlabel('real'); plt.ylabel('imag'); plt.title(f'prefix = {Ncp}')
plt.show()`},

'of-nr': {
  title:'Prefix and Doppler in 5G NR',
  what:'A car at $120$ km/h on a $28$ GHz carrier has the maximum Doppler shift $f_D=v/\\lambda$, with $v$ its speed and $\\lambda$ the wavelength. The program prints the prefix and the leakage $1-\\operatorname{sinc}^2(f_D/\\Delta f)$ of each NR spacing $\\Delta f$, with $\\operatorname{sinc}(x)=\\sin(\\pi x)/(\\pi x)$.',
  try:'Set the echo to $2\\;\\mu$s. Predict which spacings keep a prefix that covers it.',
  out:'fD = 3111 Hz\ndf =  15 kHz  Tcp = 4.69 us  fD/df = 20.7 %  leak = 13.37 %  covers the echo\ndf =  30 kHz  Tcp = 2.34 us  fD/df = 10.4 %  leak =  3.49 %  covers the echo\ndf =  60 kHz  Tcp = 1.17 us  fD/df =  5.2 %  leak =  0.88 %  covers the echo\ndf = 120 kHz  Tcp = 0.59 us  fD/df =  2.6 %  leak =  0.22 %  covers the echo',
  m:`% 5G NR at 28 GHz, 120 km/h: spacing 15*2^mu kHz, prefix 144/(30.72 MHz * 2^mu)
fD = (120/3.6)/(3e8/28e9);           % maximum Doppler shift (Hz)
echo = 0.3e-6;                       % delay of the last echo (s)
sinc = @(x) sin(pi*x)./(pi*x);       % sinc(x) = sin(pi x)/(pi x)
mu = [0 1 2 3];                      % NR numerologies
df = 15e3*2.^mu;                     % subcarrier spacing (Hz)
Tcp = 144/30.72e6./2.^mu;            % normal prefix (s)
d = fD./df;                          % Doppler shift in subcarrier spacings
leak = 1 - sinc(d).^2;               % share of the power that leaks
fprintf('fD = %.0f Hz\\n', fD)
for k = 1:numel(mu)
    ok = 'too short';
    if Tcp(k) >= echo, ok = 'covers the echo'; end
    fprintf('df = %3d kHz  Tcp = %4.2f us  fD/df = %4.1f %%  leak = %5.2f %%  %s\\n', ...
            df(k)/1e3, 1e6*Tcp(k), 100*d(k), 100*leak(k), ok)
end
x = linspace(0.001, 1.2*max(d), 200);   % offset axis, in spacings
plot(x, 100*(1 - sinc(x).^2), 'LineWidth', 1.5), hold on
plot(d, 100*leak, 'o'), hold off, grid on
xlabel('f_D/\\Deltaf'), ylabel('leakage (%)')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# 5G NR at 28 GHz, 120 km/h: spacing 15*2^mu kHz, prefix 144/(30.72 MHz * 2^mu)
fD = (120 / 3.6) / (3e8 / 28e9)      # maximum Doppler shift (Hz)
echo = 0.3e-6                        # delay of the last echo (s)
mu = np.array([0, 1, 2, 3])          # NR numerologies
df = 15e3 * 2.0**mu                  # subcarrier spacing (Hz)
Tcp = 144 / 30.72e6 / 2.0**mu        # normal prefix (s)
d = fD / df                          # Doppler shift in subcarrier spacings
leak = 1 - np.sinc(d)**2             # leaked power; np.sinc(x) = sin(pi x)/(pi x)
print(f'fD = {fD:.0f} Hz')
for k in range(len(mu)):
    ok = 'covers the echo' if Tcp[k] >= echo else 'too short'
    print(f'df = {df[k]/1e3:3.0f} kHz  Tcp = {1e6*Tcp[k]:4.2f} us  fD/df = '
          f'{100*d[k]:4.1f} %  leak = {100*leak[k]:5.2f} %  {ok}')
x = np.linspace(0.001, 1.2*d.max(), 200)   # offset axis, in spacings
plt.plot(x, 100*(1 - np.sinc(x)**2), d, 100*leak, 'o')
plt.xlabel(r'$f_D/\\Delta f$'); plt.ylabel('leakage (%)'); plt.grid(True)
plt.show()`}

};
